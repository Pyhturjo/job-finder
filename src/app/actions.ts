"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { fetchArbeitnow, type FetchResult } from "@/server/fetch-jobs";

export type FetchState = { result: FetchResult } | { failed: true } | null;

// Two clicks, or two open tabs, share one run. Otherwise we would ask
// Arbeitnow for the same pages at the same time.
let running: Promise<FetchResult> | null = null;

export async function fetchJobs(): Promise<FetchState> {
  try {
    running ??= getDb()
      .then((db) => fetchArbeitnow(db))
      .finally(() => {
        running = null;
      });
    const result = await running;
    revalidatePath("/");
    return { result };
  } catch (error) {
    console.error("Fetching jobs failed:", error);
    return { failed: true };
  }
}
