import type { Database } from "@/db/client";
import { jobs } from "@/db/schema";

export function countJobs(db: Database): Promise<number> {
  return db.$count(jobs);
}
