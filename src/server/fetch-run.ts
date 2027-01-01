import { and, desc, inArray, isNotNull, isNull } from "drizzle-orm";
import { type Database, getDb } from "@/db/client";
import { fetchRuns } from "@/db/schema";
import { isCopyWaiting } from "./copy-data";
import { fetchAll, type FetchResult } from "./fetch-jobs";

export type FetchStatus = {
  isRunning: boolean;
  // Counts up with each finished run, so a page can see that its run has ended.
  finished: number;
  results: FetchResult[] | null;
  hasFailed: boolean;
};

const boards = ["arbeitnow", "arbeitsagentur", "workingstudentjobs", "githublist"] as const;
const HOUR = 3_600_000;
const FRESH_HOURS = 12;
const RETRY_HOURS = 1;

type Runner = FetchStatus & { lastTry: Date | null };

// globalThis keeps this when Next.js reloads a file, so there is only one run.
const store = globalThis as typeof globalThis & { jobFinderFetch?: Runner };
const runner: Runner = (store.jobFinderFetch ??= {
  isRunning: false, finished: 0, results: null, hasFailed: false, lastTry: null,
});

// New jobs are due when the last good run is 12 hours old. After a run without
// internet, the next try is one hour later and not on every page.
export function isDue(lastGood: Date | null, lastTry: Date | null, now = new Date()): boolean {
  const isOld = (date: Date | null, hours: number) =>
    !date || now.getTime() - date.getTime() >= hours * HOUR;
  return isOld(lastGood, FRESH_HOURS) && isOld(lastTry, RETRY_HOURS);
}

export async function lastGoodFetch(db: Database): Promise<Date | null> {
  const [run] = await db
    .select({ startedAt: fetchRuns.startedAt })
    .from(fetchRuns)
    // A run for one company has a company's system as its source, but every full
    // run also has the boards, and those count here.
    .where(and(isNotNull(fetchRuns.finishedAt), isNull(fetchRuns.error), inArray(fetchRuns.source, boards)))
    .orderBy(desc(fetchRuns.startedAt))
    .limit(1);
  return run?.startedAt ?? null;
}

export function getFetchStatus(): FetchStatus {
  const { isRunning, finished, results, hasFailed } = runner;
  return { isRunning, finished, results, hasFailed };
}

// On Vercel, the work stops as soon as the page is sent, and a run takes minutes.
export const canFetchHere = () => !process.env.VERCEL;

// Starts a run and does not wait for it: it takes minutes, and you can use the
// app in the meantime. Two clicks or two open tabs share one run.
export function startFetch(): void {
  if (runner.isRunning || !canFetchHere()) return;
  Object.assign(runner, { isRunning: true, hasFailed: false, results: null, lastTry: new Date() });
  getDb()
    .then((db) => fetchAll(db))
    .then((results) => {
      runner.results = results;
    })
    .catch((error) => {
      console.error("Fetching jobs failed:", error);
      runner.hasFailed = true;
    })
    .finally(() => {
      runner.isRunning = false;
      runner.finished += 1;
    });
}

export async function startFetchIfDue(): Promise<void> {
  if (runner.isRunning || !canFetchHere()) return;
  const db = await getDb();
  // First your own data goes online. New jobs would be in its way.
  if (await isCopyWaiting(db)) return;
  if (isDue(await lastGoodFetch(db), runner.lastTry)) startFetch();
}
