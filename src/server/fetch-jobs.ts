import { and, eq, isNull, lt } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db/client";
import { companies, fetchRuns, jobs } from "@/db/schema";
import { readIsInGermany } from "@/lib/parse/place";
import { arbeitnowUrl, readArbeitnowPage } from "@/lib/sources/arbeitnow";
import { loaders } from "@/lib/sources/companies";
import { createHttp, type Http, HttpError } from "@/lib/sources/http";
import type { JobFeed } from "@/lib/sources/read-items";
import type { RawJob } from "@/lib/sources/types";
import { linkDuplicates } from "./link-duplicates";
import { saveJobs } from "./save-jobs";

const MAX_PAGES = 5;

export type Company = typeof companies.$inferSelect;

export type FetchResult = {
  name: string; // "Arbeitnow" or the company
  found: number; // all jobs we read
  new: number;
  updated: number;
  skipped: number; // broken or outside Germany
  outsideGermany: number;
  error: string | null;
};

function describeError(error: unknown): string {
  if (error instanceof z.ZodError) {
    return "The website changed the format of its data, so we can't read it.";
  }
  if (error instanceof HttpError && error.status === 404) {
    return "This job page does not exist. Check the link.";
  }
  if (error instanceof TypeError || (error instanceof Error && error.name === "TimeoutError")) {
    return "The website could not be reached. Check your internet connection.";
  }
  return error instanceof Error ? error.message : String(error);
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
    name, found: 0, new: 0, updated: 0, skipped: 0, outsideGermany: 0, error: null,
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
  return saved;
}

export function fetchArbeitnow(db: Database, http: Http = createHttp()): Promise<FetchResult> {
  return runSource(db, "arbeitnow", "Arbeitnow", async (result) => {
    for (let pageNumber = 1; pageNumber <= MAX_PAGES; pageNumber += 1) {
      const page = readArbeitnowPage(await http.getJson(arbeitnowUrl(pageNumber)));
      const saved = await saveFeed(db, "arbeitnow", page, result);

      // The newest jobs come first. When a page has nothing new, the rest is old.
      // After a better reading rule we go on, so old jobs get the better facts too.
      const knowWholePage = saved.new === 0 && saved.changed === 0 && saved.updated > 0;
      if (!page.hasNext || knowWholePage) break;
    }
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

    // A job that was already missing in the last good run is missing for the
    // second time now, so it is closed. If some jobs could not be read, one of
    // them may be the missing job, and we wait.
    if (company.lastCheckedAt && feed.broken === 0) {
      await db
        .update(jobs)
        .set({ closedAt: startedAt })
        .where(
          and(
            eq(jobs.companyId, company.id),
            isNull(jobs.closedAt),
            lt(jobs.lastSeenAt, company.lastCheckedAt),
          ),
        );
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
  const results = [await fetchArbeitnow(db, http)];
  const active = await db
    .select()
    .from(companies)
    .where(eq(companies.active, true))
    .orderBy(companies.name);
  for (const company of active) results.push(await fetchCompany(db, company, http));

  await linkDuplicates(db);
  return results;
}
