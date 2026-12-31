import type { z } from "zod";
import type { RawJob } from "./types";

export type JobFeed = {
  jobs: RawJob[];
  broken: number; // jobs that did not have the expected fields
};

// Checks every job on its own, so one broken job does not stop the others.
// "toJob" returns null for a job that is fine but should not be shown.
export function readItems<T>(
  items: unknown[],
  schema: z.ZodType<T>,
  toJob: (item: T) => RawJob | null,
): JobFeed {
  const jobs: RawJob[] = [];
  let broken = 0;
  for (const item of items) {
    const result = schema.safeParse(item);
    if (!result.success) {
      broken += 1;
      continue;
    }
    const job = toJob(result.data);
    if (job) jobs.push(job);
  }
  return { jobs, broken };
}
