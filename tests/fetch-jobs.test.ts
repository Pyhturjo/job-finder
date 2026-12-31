import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { openPglite, type OpenDatabase } from "@/db/client";
import { applications, fetchRuns, jobs } from "@/db/schema";
import { fetchArbeitnow } from "@/server/fetch-jobs";
import page from "./fixtures/arbeitnow-page.json";

let database: OpenDatabase;
beforeAll(async () => {
  database = await openPglite();
});
beforeEach(async () => {
  await database.db.delete(jobs);
  await database.db.delete(fetchRuns);
});
afterAll(() => database.close());

const lastPage = { ...page, links: { ...page.links, next: null } };

it("saves jobs in Germany with their facts", async () => {
  const result = await fetchArbeitnow(database.db, async () => lastPage);

  expect(result).toEqual({
    found: 4, new: 2, updated: 0, skipped: 2, outsideGermany: 1, error: null,
  });
  const [job] = await database.db
    .select()
    .from(jobs)
    .where(eq(jobs.companyName, "Beispiel Software GmbH"));
  expect(job).toMatchObject({
    city: "Berlin",
    jobKind: "student",
    isSoftware: true,
    minHours: null,
    maxHours: 20,
    germanLevel: "C1",
    germanSource: "stated",
    needsEnrolment: true,
    skills: ["React", "TypeScript"],
  });
});

it("adds no duplicates and keeps your own changes when fetching twice", async () => {
  await fetchArbeitnow(database.db, async () => lastPage);
  const [job] = await database.db.select().from(jobs);
  await database.db.update(jobs).set({ hidden: true }).where(eq(jobs.id, job.id));
  await database.db
    .insert(applications)
    .values({ jobId: job.id, status: "applied", notes: "Sent on Monday" });

  const changed = structuredClone(lastPage);
  changed.data.forEach((item) => {
    if (item.slug === job.externalId) item.title = "New title";
  });
  const second = await fetchArbeitnow(database.db, async () => changed);

  expect(second).toMatchObject({ new: 0, updated: 2 });
  expect(await database.db.$count(jobs)).toBe(2);
  const [after] = await database.db.select().from(jobs).where(eq(jobs.id, job.id));
  expect(after).toMatchObject({ title: "New title", hidden: true });
  expect(after.firstSeenAt).toEqual(job.firstSeenAt);
  const [application] = await database.db.select().from(applications);
  expect(application).toMatchObject({ status: "applied", notes: "Sent on Monday" });
});

it("saves a job once when a page lists it twice", async () => {
  const doubled = { ...lastPage, data: [...page.data, ...page.data] };
  await fetchArbeitnow(database.db, async () => doubled);

  expect(await database.db.$count(jobs)).toBe(2);
});

it("reads at most 5 pages", async () => {
  const urls: string[] = [];
  await fetchArbeitnow(database.db, async (url) => {
    urls.push(url);
    const slug = `job-${urls.length}`;
    return { ...page, data: [{ ...page.data[0], slug }] };
  });

  expect(urls).toHaveLength(5);
});

it("stops at a page that has no new jobs", async () => {
  let calls = 0;
  await fetchArbeitnow(database.db, async () => {
    calls += 1;
    return page;
  });

  expect(calls).toBe(2);
});

it("explains the problem when the data has a new format", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  const result = await fetchArbeitnow(database.db, async () => ({ hello: "world" }));

  expect(result.error).toContain("changed the format");
});

it("keeps the first page and writes down the error when page 2 fails", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  let calls = 0;
  const result = await fetchArbeitnow(database.db, async () => {
    calls += 1;
    if (calls === 2) throw new Error("No internet");
    return page;
  });

  expect(result).toMatchObject({ new: 2, error: "No internet" });
  const [run] = await database.db.select().from(fetchRuns);
  expect(run).toMatchObject({ source: "arbeitnow", new: 2, error: "No internet" });
  expect(run.finishedAt).not.toBeNull();
});
