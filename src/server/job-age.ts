import { gte, or, sql } from "drizzle-orm";
import { jobs } from "@/db/schema";

export const MAX_AGE_DAYS = 60;

// Some companies keep a post open for years. The day the job was posted counts,
// or the day we found it when the post has no date.
export const jobDate = sql<Date>`coalesce(${jobs.postedAt}, ${jobs.firstSeenAt})`;

export function isRecent(days = MAX_AGE_DAYS) {
  const oldest = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  // The same rule in two parts, so that each column keeps its own type.
  return or(gte(jobs.postedAt, oldest), sql`${jobs.postedAt} is null and ${gte(jobs.firstSeenAt, oldest)}`);
}
