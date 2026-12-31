"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { fetchAll, type FetchResult } from "@/server/fetch-jobs";

export type FetchState = { results: FetchResult[] } | { failed: true } | null;

// Two clicks, or two open tabs, share one run. Otherwise we would ask the same
// websites for the same pages at the same time.
let running: Promise<FetchResult[]> | null = null;

export async function fetchJobs(): Promise<FetchState> {
  try {
    running ??= getDb()
      .then((db) => fetchAll(db))
      .finally(() => {
        running = null;
      });
    const results = await running;
    revalidatePath("/", "layout");
    return { results };
  } catch (error) {
    console.error("Fetching jobs failed:", error);
    return { failed: true };
  }
}
