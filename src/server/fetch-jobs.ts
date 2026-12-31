import { and, desc, eq, inArray, isNotNull, isNull, lt, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db/client";
import { companies, fetchRuns, jobs } from "@/db/schema";
import { readIsInGermany } from "@/lib/parse/place";
import {
  type AdzunaKey, ADZUNA_PAGE_SIZE, adzunaSearches, adzunaUrl, readAdzunaKey, readAdzunaPage,
} from "@/lib/sources/adzuna";
import { arbeitnowUrl, readArbeitnowPage } from "@/lib/sources/arbeitnow";
import {
  AGENCY_PAGE_SIZE, type AgencyItem, agencyJobUrl, agencyOptions, agencySearchUrl, readAgencyJob,
  readAgencySearch,
} from "@/lib/sources/arbeitsagentur";
import { loaders } from "@/lib/sources/companies";
import { createHttp, type Http, HttpError } from "@/lib/sources/http";
import type { JobFeed } from "@/lib/sources/read-items";
import { isStudentSoftware, studentSearches } from "@/lib/sources/student-search";
import type { RawJob } from "@/lib/sources/types";
import { linkDuplicates } from "./link-duplicates";
import { rereadBoardJobs } from "./reread-jobs";
import { saveJobs } from "./save-jobs";

const MAX_PAGES = 20;
const MAX_AGENCY_PAGES = 60;
const MAX_AGENCY_DETAILS = 150; // one request for each job, so about 3 minutes
const MAX_ADZUNA_PAGES = 5; // a free key allows only some requests each day

export type Company = typeof companies.$inferSelect;

export type FetchResult = {
  name: string; // "Arbeitnow" or the company
  found: number; // all jobs we read
  new: number;
  updated: number;
  skipped: number; // broken or outside Germany
  outsideGermany: number;
  waiting: number; // found, but left for the next run
  error: string | null;
};

function describeError(error: unknown): string {
  if (error instanceof z.ZodError) {
    return "The website changed the format of its data, so we can't read it.";
  }
  if (error instanceof HttpError && error.status === 404) {
    return "This job page does not exist. Check the link.";
  }
  if (error instanceof HttpError && error.status === 429) {
    return "The website got too many requests. Wait about an hour, then fetch again.";
  }
  if (error instanceof TypeError || (error instanceof Error && error.name === "TimeoutError")) {
    return "The website could not be reached. Check your internet connection.";
  }
  return error instanceof Error ? error.message : String(error);
}

// Closes the open jobs that were already missing in the last good run and are
// missing again now.
async function closeMissing(db: Database, which: SQL, lastGoodRun: Date | null) {
  if (!lastGoodRun) return;
  await db
    .update(jobs)
    .set({ closedAt: new Date() })
    .where(and(which, isNull(jobs.closedAt), lt(jobs.lastSeenAt, lastGoodRun)));
}

async function lastGoodRunOf(db: Database, source: RawJob["source"]): Promise<Date | null> {
  const [run] = await db
    .select({ startedAt: fetchRuns.startedAt })
    .from(fetchRuns)
    .where(
      and(eq(fetchRuns.source, source), isNotNull(fetchRuns.finishedAt), isNull(fetchRuns.error)),
    )
    .orderBy(desc(fetchRuns.startedAt))
    .limit(1);
  return run?.startedAt ?? null;
}

// Runs one source and writes the numbers to fetch_runs. An error is recorded
// and not thrown, so the other sources still get their turn.
async function runSource(
  db: Database,
  source: RawJob["source"],
  name: string,
  work: (result: FetchResult) => Promise<void>,
): Promise<FetchResult> {
  const result: FetchResult = {
    name, found: 0, new: 0, updated: 0, skipped: 0, outsideGermany: 0, waiting: 0, error: null,
  };
  const [run] = await db.insert(fetchRuns).values({ source }).returning({ id: fetchRuns.id });

  try {
    await work(result);
  } catch (error) {
    // Jobs that were saved before the error stay saved, so the numbers stay.
    console.error(`${name}:`, error);
    result.error = describeError(error);
  }

  await db
    .update(fetchRuns)
    .set({
      finishedAt: new Date(),
      found: result.found,
      new: result.new,
      updated: result.updated,
      skipped: result.skipped,
      error: result.error,
    })
    .where(eq(fetchRuns.id, run.id));
  return result;
}

async function saveFeed(
  db: Database,
  source: RawJob["source"],
  feed: JobFeed,
  result: FetchResult,
  companyId: number | null = null,
) {
  const inGermany = feed.jobs.filter(
    (job) => (job.isInGermany ?? readIsInGermany(job.location)) !== false,
  );
  const saved = await saveJobs(db, source, inGermany, companyId);

  const outside = feed.jobs.length - inGermany.length;
  result.found += feed.jobs.length + feed.broken;
  result.outsideGermany += outside;
  result.skipped += feed.broken + outside;
  result.new += saved.new;
  result.updated += saved.updated;
}

export function fetchArbeitnow(db: Database, http: Http = createHttp()): Promise<FetchResult> {
  return runSource(db, "arbeitnow", "Arbeitnow", async (result) => {
    for (let pageNumber = 1; pageNumber <= MAX_PAGES; pageNumber += 1) {
      const page = readArbeitnowPage(await http.getJson(arbeitnowUrl(pageNumber)));
      await saveFeed(db, "arbeitnow", page, result);

      // New jobs can be on any page, so we read them all.
      if (!page.hasNext) break;
    }
  });
}

// Reads every page of the agency's searches. The list has titles, but no texts.
async function listAgencyJobs(http: Http) {
  const items = new Map<string, AgencyItem>();
  let broken = 0;
  let isComplete = true;
  for (const words of studentSearches) {
    for (let pageNumber = 1; ; pageNumber += 1) {
      const page = readAgencySearch(
        await http.getJson(agencySearchUrl(words, pageNumber), agencyOptions),
      );
      broken += page.broken;
      for (const item of page.items) items.set(item.referenznummer, item);

      const isLastPage = pageNumber * AGENCY_PAGE_SIZE >= page.total;
      if (isLastPage) break;
      if (page.size === 0 || pageNumber === MAX_AGENCY_PAGES) {
        isComplete = false;
        break;
      }
    }
  }
  return { items: [...items.values()], broken, isComplete };
}

export function fetchArbeitsagentur(
  db: Database,
  http: Http = createHttp(),
  maxDetails = MAX_AGENCY_DETAILS,
): Promise<FetchResult> {
  return runSource(db, "arbeitsagentur", "Arbeitsagentur", async (result) => {
    const lastGoodRun = await lastGoodRunOf(db, "arbeitsagentur");
    const list = await listAgencyJobs(http);
    result.found = list.items.length + list.broken;
    result.skipped = list.broken;

    const savedJobs = await db
      .select({ externalId: jobs.externalId, lastSeenAt: jobs.lastSeenAt })
      .from(jobs)
      .where(eq(jobs.source, "arbeitsagentur"));
    const savedAt = new Map(savedJobs.map((job) => [job.externalId, job.lastSeenAt]));

    // Loading a text costs one request, so we load only what we need: student
    // software jobs that are new, or that changed since we last saw them.
    const same: string[] = [];
    const toLoad: AgencyItem[] = [];
    for (const item of list.items) {
      const seenAt = savedAt.get(item.referenznummer);
      if (seenAt && seenAt >= item.aenderungsdatum) same.push(item.referenznummer);
      else if (seenAt || isStudentSoftware(item.stellenangebotsTitel)) toLoad.push(item);
    }
    if (same.length > 0) {
      await db
        .update(jobs)
        .set({ lastSeenAt: new Date(), closedAt: null })
        .where(and(eq(jobs.source, "arbeitsagentur"), inArray(jobs.externalId, same)));
      result.updated += same.length;
    }

    // The newest first. What is left waits for the next run.
    toLoad.sort((a, b) => b.aenderungsdatum.getTime() - a.aenderungsdatum.getTime());
    result.waiting = Math.max(0, toLoad.length - maxDetails);
    for (const item of toLoad.slice(0, maxDetails)) {
      let job: RawJob;
      try {
        const url = agencyJobUrl(item.referenznummer);
        job = readAgencyJob(item, await http.getJson(url, agencyOptions));
      } catch (error) {
        // One job that was just taken offline, or has no text, stops nothing.
        const isOneBadJob =
          error instanceof z.ZodError || (error instanceof HttpError && error.status === 404);
        if (!isOneBadJob) throw error;
        result.skipped += 1;
        continue;
      }
      const numbers = { ...result, found: 0 };
      await saveFeed(db, "arbeitsagentur", { jobs: [job], broken: 0 }, numbers);
      Object.assign(result, { ...numbers, found: result.found });
    }

    if (list.isComplete && list.broken === 0 && result.waiting === 0) {
      await closeMissing(db, eq(jobs.source, "arbeitsagentur"), lastGoodRun);
    }
  });
}

export function fetchAdzuna(
  db: Database,
  key: AdzunaKey,
  http: Http = createHttp(),
): Promise<FetchResult> {
  return runSource(db, "adzuna", "Adzuna", async (result) => {
    const lastGoodRun = await lastGoodRunOf(db, "adzuna");
    let isComplete = true;
    try {
      for (const words of adzunaSearches) {
        for (let pageNumber = 1; ; pageNumber += 1) {
          const page = readAdzunaPage(await http.getJson(adzunaUrl(key, words, pageNumber)));
          await saveFeed(db, "adzuna", page, result);
          if (page.broken > 0) isComplete = false;
          if (page.size < ADZUNA_PAGE_SIZE) break;
          if (pageNumber === MAX_ADZUNA_PAGES) {
            isComplete = false;
            break;
          }
        }
      }
    } catch (error) {
      if (error instanceof HttpError && (error.status === 401 || error.status === 403)) {
        throw new Error(
          "Adzuna did not accept your key. Check ADZUNA_APP_ID and ADZUNA_APP_KEY in the file .env.local, then start the app again.",
        );
      }
      throw error;
    }
    if (isComplete) await closeMissing(db, eq(jobs.source, "adzuna"), lastGoodRun);
  });
}

export async function fetchCompany(
  db: Database,
  company: Company,
  http: Http = createHttp(),
): Promise<FetchResult> {
  const startedAt = new Date();
  const result = await runSource(db, company.system, company.name, async (numbers) => {
    const feed = await loaders[company.system](company.slug, company.name, http);
    await saveFeed(db, company.system, feed, numbers, company.id);

    // If some jobs could not be read, one of them may be the missing job, and
    // we wait.
    if (feed.broken === 0) {
      await closeMissing(db, eq(jobs.companyId, company.id), company.lastCheckedAt);
    }
  });

  // "Last checked" only moves after a good run. That is how a failed run can
  // never close a job.
  await db
    .update(companies)
    .set(result.error ? { lastError: result.error } : { lastCheckedAt: startedAt, lastError: null })
    .where(eq(companies.id, company.id));
  return result;
}

export async function fetchAll(db: Database, http: Http = createHttp()): Promise<FetchResult[]> {
  const adzunaKey = readAdzunaKey(process.env);
  // These are different websites, so they can load at the same time. Each
  // website still gets only one request at a time.
  const [companyResults, ...boardResults] = await Promise.all([
    fetchActiveCompanies(db, http),
    fetchArbeitnow(db, http),
    fetchArbeitsagentur(db, http),
    ...(adzunaKey ? [fetchAdzuna(db, adzunaKey, http)] : []),
  ]);

  await rereadBoardJobs(db);
  await linkDuplicates(db);
  return [...boardResults, ...companyResults];
}

async function fetchActiveCompanies(db: Database, http: Http): Promise<FetchResult[]> {
  const results: FetchResult[] = [];
  const active = await db
    .select()
    .from(companies)
    .where(eq(companies.active, true))
    .orderBy(companies.name);
  for (const company of active) results.push(await fetchCompany(db, company, http));
  return results;
}
