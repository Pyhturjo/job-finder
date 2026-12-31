import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import { jobs } from "@/db/schema";

export type JobCounts = { all: number; studentSoftware: number };

export async function countJobs(db: Database): Promise<JobCounts> {
  const [all, studentSoftware] = await Promise.all([
    db.$count(jobs),
    db.$count(jobs, and(eq(jobs.jobKind, "student"), eq(jobs.isSoftware, true))),
  ]);
  return { all, studentSoftware };
}
