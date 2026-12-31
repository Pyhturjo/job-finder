import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db/client";
import { fetchRuns } from "@/db/schema";
import { readIsInGermany } from "@/lib/parse/place";
import { arbeitnowUrl, readArbeitnowPage } from "@/lib/sources/arbeitnow";
import { createGetJson, type GetJson } from "@/lib/sources/http";
import { saveJobs } from "./save-jobs";

const MAX_PAGES = 5;

export type FetchResult = {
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
  if (error instanceof TypeError || (error instanceof Error && error.name === "TimeoutError")) {
    return "The website could not be reached. Check your internet connection.";
  }
  return error instanceof Error ? error.message : String(error);
}

export async function fetchArbeitnow(
  db: Database,
  getJson: GetJson = createGetJson(),
): Promise<FetchResult> {
  const result: FetchResult = {
    found: 0, new: 0, updated: 0, skipped: 0, outsideGermany: 0, error: null,
  };
  const [run] = await db
    .insert(fetchRuns)
    .values({ source: "arbeitnow" })
    .returning({ id: fetchRuns.id });

  try {
    for (let pageNumber = 1; pageNumber <= MAX_PAGES; pageNumber += 1) {
      const page = readArbeitnowPage(await getJson(arbeitnowUrl(pageNumber)));
      const inGermany = page.jobs.filter((job) => readIsInGermany(job.location) !== false);
      const saved = await saveJobs(db, "arbeitnow", inGermany);

      const outside = page.jobs.length - inGermany.length;
      result.found += page.jobs.length + page.broken;
      result.outsideGermany += outside;
      result.skipped += page.broken + outside;
      result.new += saved.new;
      result.updated += saved.updated;

      // The newest jobs come first. When we know a whole page, the rest is old.
      const knowWholePage = saved.new === 0 && saved.updated > 0;
      if (!page.hasNext || knowWholePage) break;
    }
  } catch (error) {
    // The jobs from earlier pages are already saved, so we keep those numbers.
    console.error("Arbeitnow:", error);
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
