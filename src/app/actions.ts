"use server";

import { requireLogin } from "@/server/auth";
import { startFetch, startFetchIfDue } from "@/server/fetch-run";

// Both only start the run. The page asks /fetch-status how it is going.
export async function fetchJobs(): Promise<void> {
  await requireLogin();
  startFetch();
}

export async function fetchJobsIfDue(): Promise<void> {
  await requireLogin();
  try {
    await startFetchIfDue();
  } catch (error) {
    // The page itself already explains a problem with the database.
    console.error("The last fetch could not be read:", error);
  }
}
