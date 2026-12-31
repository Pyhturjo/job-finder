import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/db/client";
import { jobs } from "@/db/schema";
import { compareCities } from "@/lib/city-stats";
import { isRecent } from "./job-age";

export async function getCityComparison(db: Database) {
  const rows = await db
    .select({
      city: jobs.city,
      companyName: jobs.companyName,
      germanLevel: jobs.germanLevel,
      skills: jobs.skills,
      date: jobs.postedAt,
      firstSeenAt: jobs.firstSeenAt,
    })
    .from(jobs)
    .where(
      and(
        eq(jobs.jobKind, "student"),
        eq(jobs.isSoftware, true),
        isNull(jobs.closedAt),
        isNull(jobs.mainJobId),
        isRecent(),
      ),
    );

  const times = rows.map((row) => (row.date ?? row.firstSeenAt).getTime());
  return {
    cities: compareCities(rows),
    total: rows.length,
    withoutCity: rows.filter((row) => row.city === null).length,
    from: times.length > 0 ? new Date(Math.min(...times)) : null,
    to: times.length > 0 ? new Date(Math.max(...times)) : null,
  };
}
