import { eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { openPglite, type OpenDatabase } from "@/db/client";
import { fetchRuns, jobs } from "@/db/schema";
import type { Http } from "@/lib/sources/http";
import { fetchArbeitsagentur, fetchStudentJobs } from "@/server/fetch-jobs";
import agency from "./fixtures/arbeitsagentur-search.json";
import studentJobs from "./fixtures/workingstudentjobs-page.json";

let database: OpenDatabase;
beforeAll(async () => {
  database = await openPglite();
});
beforeEach(async () => {
  await database.db.delete(jobs);
  await database.db.delete(fetchRuns);
});
afterAll(() => database.close());

const makeHttp = (getJson: Http["getJson"]): Http => ({
  getJson,
  getText: () => Promise.reject(new Error("Not used")),
});

type List = { ergebnisliste: unknown[]; maxErgebnisse: number };
const goodItems = agency.ergebnisliste.slice(0, 3);
const goodList: List = { ergebnisliste: goodItems, maxErgebnisse: 3 };
const noList: List = { ergebnisliste: [], maxErgebnisse: 0 };

// Runs the real code with our own lists and counts the loaded job texts.
async function fetchAgency(list: List, maxDetails?: number, text: unknown = "Bis 20 Stunden pro Woche.") {
  let details = 0;
  const result = await fetchArbeitsagentur(
    database.db,
    makeHttp(async (url) => {
      if (!url.includes("/jobdetails/")) return list;
      details += 1;
      return { stellenangebotsBeschreibung: text };
    }),
    maxDetails,
  );
  return { ...result, details };
}

it("loads the text only for student software jobs", async () => {
  expect(await fetchAgency(goodList)).toMatchObject({
    found: 3, new: 2, updated: 0, skipped: 0, waiting: 0, details: 2, error: null,
  });
  const [job] = await database.db
    .select()
    .from(jobs)
    .where(eq(jobs.externalId, "10001-1000000001-S"));
  expect(job).toMatchObject({
    source: "arbeitsagentur", city: "Nürnberg", jobKind: "student", isSoftware: true, maxHours: 20,
  });
});

it("does not load the text again until the job changes", async () => {
  await fetchAgency(goodList);
  expect(await fetchAgency(goodList)).toMatchObject({ new: 0, updated: 2, details: 0 });

  const changed = goodItems.map((item, index) =>
    index === 0 ? { ...item, aenderungsdatum: "2099-01-01T00:00:00" } : item,
  );
  expect(await fetchAgency({ ...goodList, ergebnisliste: changed })).toMatchObject({
    new: 0, updated: 2, details: 1,
  });
});

it("leaves the rest for the next run", async () => {
  expect(await fetchAgency(goodList, 1)).toMatchObject({ new: 1, waiting: 1 });
  const [first] = await database.db.select().from(jobs);
  expect(first.externalId).toBe("10001-1000000003-S"); // the newest
  expect(await fetchAgency(goodList, 1)).toMatchObject({ new: 1, updated: 1, waiting: 0 });
});

it("closes a job after it is missing twice", async () => {
  const closed = async () => (await database.db.select().from(jobs)).filter((job) => job.closedAt);
  await fetchAgency(goodList);
  await fetchAgency(noList);
  expect(await closed()).toHaveLength(0);
  await fetchAgency(noList);
  expect(await closed()).toHaveLength(2);

  await fetchAgency(goodList);
  expect(await closed()).toHaveLength(0);
});

it("skips a job without a text and carries on", async () => {
  expect(await fetchAgency(goodList, undefined, null)).toMatchObject({
    new: 0, skipped: 2, error: null,
  });
});

it("saves jobs from workingstudentjobs.de, page by page", async () => {
  const urls: string[] = [];
  const result = await fetchStudentJobs(
    database.db,
    makeHttp(async (url) => {
      urls.push(url);
      return urls.length === 1 ? studentJobs : { data: [], links: { next: null } };
    }),
  );
  expect(urls).toHaveLength(2);
  expect(result).toMatchObject({ new: 2, skipped: 1, error: null });
  const saved = await database.db.select().from(jobs).orderBy(jobs.externalId);
  expect(saved[0]).toMatchObject({
    city: "München", jobKind: "student", isSoftware: true, minHours: 15, maxHours: 20,
    germanLevel: "C1", germanSource: "stated", needsEnrolment: true, skills: ["PostgreSQL", "Python"],
  });
  expect(saved[1]).toMatchObject({ jobKind: "other", germanLevel: "none" });
});

it("closes a job that is gone from workingstudentjobs.de twice", async () => {
  const [job] = studentJobs.data;
  const run = (data: unknown[]) =>
    fetchStudentJobs(database.db, makeHttp(async () => ({ data, links: { next: null } })));
  const open = () => database.db.$count(jobs, isNull(jobs.closedAt));
  await run([job]);
  await run([]);
  expect(await open()).toBe(1);
  await run([]);
  expect(await open()).toBe(0);
});
