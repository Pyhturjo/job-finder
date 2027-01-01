import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { openPglite, type OpenDatabase } from "@/db/client";
import { applications, fetchRuns, jobs } from "@/db/schema";
import type { Http } from "@/lib/sources/http";
import { fetchArbeitnow } from "@/server/fetch-jobs";
import { isDue, lastGoodFetch } from "@/server/fetch-run";
import { rereadBoardJobs } from "@/server/reread-jobs";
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

// Runs the real code with our own pages, so the test needs no internet.
const fetchPages = (getJson: Http["getJson"]) =>
  fetchArbeitnow(database.db, { getJson, getText: () => Promise.reject(new Error("Not used")) });

const lastPage = { ...page, links: { ...page.links, next: null } };

it("saves jobs in Germany with their facts", async () => {
  const result = await fetchPages(async () => lastPage);

  expect(result).toEqual({
    name: "Arbeitnow", found: 4, new: 2, updated: 0, skipped: 2, outsideGermany: 1, waiting: 0, error: null,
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
  await fetchPages(async () => lastPage);
  const [job] = await database.db.select().from(jobs);
  await database.db.update(jobs).set({ hidden: true }).where(eq(jobs.id, job.id));
  await database.db
    .insert(applications)
    .values({ jobId: job.id, status: "applied", notes: "Sent on Monday" });

  const changed = structuredClone(lastPage);
  changed.data.forEach((item) => {
    if (item.slug === job.externalId) item.title = "New title";
  });
  const second = await fetchPages(async () => changed);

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
  await fetchPages(async () => doubled);

  expect(await database.db.$count(jobs)).toBe(2);
});

it("reads at most 20 pages", async () => {
  const urls: string[] = [];
  await fetchPages(async (url) => {
    urls.push(url);
    const slug = `job-${urls.length}`;
    return { ...page, data: [{ ...page.data[0], slug }] };
  });

  expect(urls).toHaveLength(20);
});

it("reads on when a page has no new jobs, because the next one can have some", async () => {
  await fetchPages(async () => lastPage);
  const urls: string[] = [];
  const result = await fetchPages(async (url) => {
    urls.push(url);
    if (urls.length === 1) return page;
    return { ...lastPage, data: [{ ...page.data[0], slug: "new-job" }] };
  });

  expect(urls).toHaveLength(2);
  expect(result.new).toBe(1);
});

it("reads saved posts again, so a better rule also corrects older jobs", async () => {
  await fetchPages(async () => lastPage);
  expect(await rereadBoardJobs(database.db)).toBe(0);

  const isExample = eq(jobs.companyName, "Beispiel Software GmbH");
  await database.db
    .update(jobs)
    .set({ germanLevel: "A1", maxHours: 5, hidden: true })
    .where(isExample);
  expect(await rereadBoardJobs(database.db)).toBe(1);
  const [job] = await database.db.select().from(jobs).where(isExample);
  expect(job).toMatchObject({ germanLevel: "C1", maxHours: 20, isSoftware: true, hidden: true });
});

it("explains the problem when the data has a new format", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  const result = await fetchPages(async () => ({ hello: "world" }));

  expect(result.error).toContain("changed the format");
});

it("keeps the first page and writes down the error when page 2 fails", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  let calls = 0;
  const result = await fetchPages(async () => {
    calls += 1;
    if (calls === 2) throw new Error("No internet");
    return page;
  });

  expect(result).toMatchObject({ new: 2, error: "No internet" });
  const [run] = await database.db.select().from(fetchRuns);
  expect(run).toMatchObject({ source: "arbeitnow", new: 2, error: "No internet" });
  expect(run.finishedAt).not.toBeNull();
});

it("looks for new jobs by itself only when the last good run is old", async () => {
  const now = new Date("2027-01-02T12:00:00Z");
  const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3_600_000);
  expect(isDue(null, null, now)).toBe(true);
  expect(isDue(hoursAgo(11), null, now)).toBe(false);
  expect(isDue(hoursAgo(12), null, now)).toBe(true);
  // Without internet: not on every page, but again after an hour.
  expect(isDue(hoursAgo(30), hoursAgo(0.5), now)).toBe(false);
  expect(isDue(hoursAgo(30), hoursAgo(1), now)).toBe(true);
});

it("counts a run only when it was good and asked a job board", async () => {
  const { db } = database;
  const time = (hour: number) => new Date(Date.UTC(2027, 0, 1, hour));
  await db.insert(fetchRuns).values([
    { source: "arbeitnow", startedAt: time(1), finishedAt: time(2) },
    { source: "arbeitnow", startedAt: time(3), finishedAt: time(4), error: "No internet" },
    { source: "lever", startedAt: time(5), finishedAt: time(6) },
    { source: "githublist", startedAt: time(7) },
  ]);
  expect(await lastGoodFetch(db)).toEqual(time(1));
});
