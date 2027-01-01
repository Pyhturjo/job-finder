import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { openPglite, type OpenDatabase } from "@/db/client";
import { companies, fetchRuns, jobs } from "@/db/schema";
import { readFilters } from "@/lib/job-filters";
import { hasNoReply } from "@/lib/board";
import { type Http, HttpError } from "@/lib/sources/http";
import { saveNotes, setHidden, setStatus } from "@/server/applications";
import { type Company, fetchAll, fetchCompany } from "@/server/fetch-jobs";
import { countChoices, countJobs, getJob, listApplications, listFilterOptions, listJobs } from "@/server/jobs";
import { linkDuplicates } from "@/server/link-duplicates";
import { getProfile, saveProfile } from "@/server/profile";
import arbeitnow from "./fixtures/arbeitnow-page.json";
import lever from "./fixtures/lever.json";

let database: OpenDatabase;
beforeAll(async () => {
  database = await openPglite();
});
beforeEach(async () => {
  await database.db.delete(jobs);
  await database.db.delete(companies);
  await database.db.delete(fetchRuns);
  await saveProfile(database.db, { cities: [], germanLevel: null, maxHours: 20, acceptRemote: true });
});
afterAll(() => database.close());

type NewJob = typeof jobs.$inferInsert;
let nextId = 0;
async function addJob(values: Partial<NewJob> = {}): Promise<number> {
  nextId += 1;
  const [job] = await database.db
    .insert(jobs)
    .values({
      source: "arbeitnow",
      externalId: `job-${nextId}`,
      title: "Werkstudent Softwareentwicklung",
      companyName: "Beispiel GmbH",
      descriptionHtml: "",
      descriptionText: "",
      jobKind: "student",
      isSoftware: true,
      ...values,
    })
    .returning({ id: jobs.id });
  return job.id;
}

async function list(params: Record<string, string> = {}) {
  const profile = await getProfile(database.db);
  return listJobs(database.db, readFilters(params), profile);
}
const titles = async (params?: Record<string, string>) =>
  (await list(params)).rows.map((row) => row.title).sort();

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

describe("jobs list", () => {
  it("leaves out posts older than 60 days until you ask for them", async () => {
    await addJob({ title: "Recent", postedAt: daysAgo(59) });
    await addJob({ title: "No date" });
    await addJob({ title: "Old", postedAt: daysAgo(61) });
    await addJob({ title: "Old, pasted", postedAt: daysAgo(400), source: "manual" });
    const applied = await addJob({ title: "Old, applied", postedAt: daysAgo(400) });
    await setStatus(database.db, applied, "applied");

    expect(await titles()).toEqual(["No date", "Old, applied", "Old, pasted", "Recent"]);
    expect((await list()).oldAndLeftOut).toBe(1);
    expect(await titles({ old: "yes" })).toContain("Old");
    expect((await list({ posted: "any" })).oldAndLeftOut).toBe(0);
    expect((await countJobs(database.db)).studentSoftware).toBe(2);
  });

  it("filters by the days since the job was posted, and counts them", async () => {
    await addJob({ title: "Today", postedAt: daysAgo(0.1), workplace: "remote" });
    await addJob({ title: "This week", postedAt: daysAgo(5) });
    await addJob({ title: "Last year", postedAt: daysAgo(300) });

    expect(await titles({ posted: "1" })).toEqual(["Today"]);
    expect(await titles({ posted: "7" })).toEqual(["This week", "Today"]);
    expect(await titles({ posted: "any" })).toHaveLength(3);

    const profile = await getProfile(database.db);
    const count = (params: Record<string, string>) =>
      countChoices(database.db, readFilters(params), profile);
    expect((await count({ posted: "1" })).posted).toEqual({
      1: 1, 3: 1, 7: 2, 14: 2, 30: 2, any: 3, usual: 2,
    });
    expect((await count({ workplace: "remote" })).workplace).toEqual({
      remote: 1, hybrid: 0, onsite: 0, unknown: 1,
    });
  });

  it("sorts the list", async () => {
    await addJob({ title: "1", companyName: "b", germanLevel: "C1", postedAt: daysAgo(1) });
    await addJob({ title: "2", companyName: "C", germanLevel: null, postedAt: daysAgo(2) });
    await addJob({ title: "3", companyName: "A", germanLevel: "none", postedAt: daysAgo(3) });
    const order = async (sort: string) => (await list({ sort })).rows.map((row) => row.title).join("");

    expect(await order("newest")).toBe("123");
    expect(await order("oldest")).toBe("321");
    expect(await order("company")).toBe("312");
    expect(await order("german")).toBe("312");
  });

  it("shows open student software jobs and pasted jobs, newest first", async () => {
    await addJob({ title: "Old", postedAt: daysAgo(50) });
    await addJob({ title: "New", postedAt: daysAgo(20) });
    await addJob({ title: "Pasted", source: "manual", jobKind: "other", isSoftware: false });
    await addJob({ title: "Marketing", isSoftware: false });
    await addJob({ title: "Full time", jobKind: "full_time" });
    await addJob({ title: "Closed", closedAt: new Date() });

    expect((await list()).rows.map((row) => row.title)).toEqual(["Pasted", "New", "Old"]);
    expect(await titles({ show: "student" })).toEqual(["Marketing", "New", "Old"]);
    expect(await countJobs(database.db)).toEqual({ all: 5, student: 3, studentSoftware: 2 });
  });

  it("filters by every field", async () => {
    await addJob({
      title: "A", city: "Berlin", workplace: "remote", germanLevel: "none", minHours: 10,
      skills: ["React"], source: "lever",
    });
    await addJob({ title: "B", city: "Bonn", germanLevel: "B2", minHours: 20 });
    await addJob({ title: "C 100%", germanLevel: null, descriptionText: "We use React" });

    expect(await titles({ city: "Berlin" })).toEqual(["A"]);
    expect(await titles({ workplace: "remote" })).toEqual(["A"]);
    expect(await titles({ workplace: "hybrid" })).toEqual([]);
    expect(await titles({ workplace: "unknown" })).not.toContain("A");
    expect(await titles({ skill: "React" })).toEqual(["A"]);
    expect(await titles({ source: "lever" })).toEqual(["A"]);
    expect(await titles({ german: "none" })).toEqual(["A"]);
    expect(await titles({ german: "unknown" })).toEqual(["C 100%"]);
    expect(await titles({ german: "B1" })).toEqual(["A", "C 100%"]);
    expect(await titles({ german: "B2" })).toEqual(["A", "B", "C 100%"]);
    expect(await titles({ hours: "15" })).toEqual(["A", "C 100%"]);
    expect(await titles({ q: "react we" })).toEqual(["C 100%"]);
    expect(await titles({ q: "100%" })).toEqual(["C 100%"]);
    expect(await titles({ q: "%" })).toEqual(["C 100%"]);
    expect(await listFilterOptions(database.db, readFilters({}))).toEqual({
      cities: ["Berlin", "Bonn"], skills: ["React"],
    });
  });

  it("uses your settings for 'fits me'", async () => {
    await saveProfile(database.db, {
      cities: ["Berlin"], germanLevel: "B1", maxHours: 16, acceptRemote: true,
    });
    await addJob({ title: "Fits", city: "Berlin", germanLevel: "A2", minHours: 10 });
    await addJob({ title: "Remote", city: "Bonn", workplace: "remote" });
    await addJob({ title: "Not stated" });
    await addJob({ title: "Wrong city", city: "Bonn" });
    await addJob({ title: "Too much German", city: "Berlin", germanLevel: "C1" });
    await addJob({ title: "Too many hours", city: "Berlin", minHours: 20 });

    expect(await titles({ fit: "yes" })).toEqual(["Fits", "Not stated", "Remote"]);
  });

  it("shows 25 jobs on a page and stays on the last page", async () => {
    for (let i = 0; i < 26; i += 1) await addJob();

    expect(await list()).toMatchObject({ total: 26, page: 1, pages: 2 });
    const last = await list({ page: "9" });
    expect(last.page).toBe(2);
    expect(last.rows).toHaveLength(1);
  });

  it("moves hidden jobs to their own list", async () => {
    const id = await addJob({ title: "Boring" });
    await setHidden(database.db, id, true);

    expect(await titles()).toEqual([]);
    expect(await titles({ show: "hidden" })).toEqual(["Boring"]);
  });
});

describe("status, notes and history", () => {
  it("writes every status change to the history", async () => {
    const id = await addJob();
    await setStatus(database.db, id, "saved");
    await setStatus(database.db, id, "applied");
    await setStatus(database.db, id, "applied"); // no change, so no event
    await setStatus(database.db, id, "interviewing");

    const job = await getJob(database.db, id);
    expect(job?.application?.status).toBe("interviewing");
    expect(job?.application?.appliedAt).toBeInstanceOf(Date);
    expect(job?.events.map((event) => [event.fromStatus, event.toStatus])).toEqual([
      ["applied", "interviewing"],
      ["saved", "applied"],
      ["new", "saved"],
    ]);
    expect(await titles({ status: "interviewing" })).toHaveLength(1);
    expect(await titles({ status: "new" })).toHaveLength(0);
  });

  it("keeps notes and status apart", async () => {
    const id = await addJob();
    await saveNotes(database.db, id, "Ask about hours");
    expect(await titles({ status: "new" })).toHaveLength(1);
    await setStatus(database.db, id, "saved");

    expect((await getJob(database.db, id))?.application).toMatchObject({
      status: "saved", notes: "Ask about hours",
    });
  });

  it("still shows a closed job that you applied to", async () => {
    const id = await addJob({ closedAt: new Date() });
    expect(await titles()).toHaveLength(0);
    await setStatus(database.db, id, "applied");
    expect(await titles()).toHaveLength(1);
  });
});

describe("the same job from two sources", () => {
  const board = { title: "Werkstudent (m/w/d) Backend", city: "Berlin" } as const;
  const company = { ...board, title: "Werkstudent Backend", source: "personio" } as const;

  it("shows the company's own page and keeps both links", async () => {
    const copy = await addJob(board);
    const main = await addJob(company);
    await linkDuplicates(database.db);

    expect((await list()).rows.map((row) => row.id)).toEqual([main]);
    expect((await getJob(database.db, main))?.copies).toMatchObject([{ id: copy }]);
  });

  it("keeps the job that has your status", async () => {
    const tracked = await addJob(board);
    await addJob(company);
    await setStatus(database.db, tracked, "applied");
    await linkDuplicates(database.db);

    expect((await list()).rows.map((row) => row.id)).toEqual([tracked]);
  });

  it("shows the copy again when the main job closes", async () => {
    const copy = await addJob(board);
    const main = await addJob(company);
    await linkDuplicates(database.db);
    await database.db.update(jobs).set({ closedAt: new Date() }).where(eq(jobs.id, main));
    await linkDuplicates(database.db);

    expect((await list()).rows.map((row) => row.id)).toEqual([copy]);
  });
});

describe("fetching from companies", () => {
  const studentJob = lever[0];
  const makeHttp = (getJson: Http["getJson"]): Http => ({
    getJson, getText: () => Promise.reject(new Error("Not used")),
  });

  async function addCompany(): Promise<Company> {
    const [company] = await database.db
      .insert(companies)
      .values({ name: "Beispiel", system: "lever", slug: "beispiel" })
      .returning();
    return company;
  }
  // Each run waits a moment, so the saved times are different.
  async function run(id: number, getJson: Http["getJson"]) {
    await new Promise((resolve) => setTimeout(resolve, 5));
    const [company] = await database.db.select().from(companies).where(eq(companies.id, id));
    return fetchCompany(database.db, company, makeHttp(getJson));
  }
  const isClosed = async () =>
    (await database.db.select({ closedAt: jobs.closedAt }).from(jobs))[0].closedAt !== null;

  it("closes a job only after two good runs without it", async () => {
    const { id } = await addCompany();
    await run(id, async () => [studentJob]);
    await run(id, async () => []);
    expect(await isClosed()).toBe(false);
    await run(id, async () => []);
    expect(await isClosed()).toBe(true);

    await run(id, async () => [studentJob]);
    expect(await isClosed()).toBe(false);
  });

  it("never closes jobs after a failed run", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { id } = await addCompany();
    const fail = async () => {
      throw new HttpError(500);
    };
    await run(id, async () => [studentJob]);
    await run(id, fail);
    await run(id, fail);
    await run(id, async () => []);
    expect(await isClosed()).toBe(false);
  });

  it("carries on when one source is broken", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await addCompany();
    await database.db
      .insert(companies)
      .values({ name: "Aus", system: "lever", slug: "aus", active: false });
    await database.db.insert(companies).values({ name: "Alt", system: "lever", slug: "alt" });

    const results = await fetchAll(
      database.db,
      makeHttp(async (url) => {
        if (url.includes("arbeitsagentur")) return { maxErgebnisse: 0 };
        if (url.includes("workingstudentjobs")) return { data: [], links: {} };
        if (url.includes("githubusercontent")) return { jobs: [] };
        if (url.includes("arbeitnow")) return { ...arbeitnow, links: { next: null } };
        if (url.includes("/alt?")) throw new HttpError(404);
        return lever;
      }),
    );

    expect(results.map((result) => [result.name, result.new, result.error !== null])).toEqual([
      ["Arbeitnow", 2, false],
      ["Arbeitsagentur", 0, false],
      ["workingstudentjobs.de", 0, false],
      ["GitHub job list", 0, false],
      ["Alt", 0, true],
      ["Beispiel", 1, false],
    ]);
    const [broken] = await database.db.select().from(companies).where(eq(companies.name, "Alt"));
    expect(broken.lastError).toContain("does not exist");
    expect(broken.lastCheckedAt).toBeNull();
  });
});

describe("the application board", () => {
  it("has every job with a status and the day of its last change", async () => {
    const first = await addJob({ title: "First" });
    const second = await addJob({ title: "Second" });
    const hidden = await addJob();
    await addJob();
    await setStatus(database.db, first, "saved");
    await setStatus(database.db, first, "applied");
    await setStatus(database.db, second, "saved");
    await setStatus(database.db, hidden, "saved");
    await setHidden(database.db, hidden, true);
    const rows = await listApplications(database.db);
    expect(rows.map((row) => [row.title, row.status])).toEqual([["Second", "saved"], ["First", "applied"]]);
    expect(rows[0].since).toBeInstanceOf(Date);
  });
  it("marks only applications that wait for 30 days", () => {
    expect(hasNoReply("applied", 30)).toBe(true);
    expect(hasNoReply("applied", 29)).toBe(false);
    expect(hasNoReply("interviewing", 90)).toBe(false);
  });
});
