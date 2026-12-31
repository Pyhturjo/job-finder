import { and, eq, getTableColumns, inArray, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import { jobs } from "@/db/schema";
import { parseJob } from "@/lib/parse";
import { htmlToText } from "@/lib/parse/html";
import type { RawJob } from "@/lib/sources/types";

type NewJob = typeof jobs.$inferInsert;

// When a job is already saved, only these columns get new values. Everything
// else stays, such as "hidden" and the day we first saw the job.
const refreshed = [
  "companyId", "title", "locationRaw", "city", "isRemote", "url", "descriptionHtml", "descriptionText",
  "language", "jobKind", "isSoftware", "minHours", "maxHours", "germanLevel", "germanSource",
  "needsEnrolment", "minSemestersLeft", "skills", "postedAt", "deadlineAt", "lastSeenAt",
  "closedAt",
] as const satisfies (keyof NewJob)[];

function toRow(job: RawJob, companyId: number | null, now: Date): NewJob {
  const text = htmlToText(job.descriptionHtml);
  return {
    source: job.source,
    externalId: job.externalId,
    title: job.title,
    companyName: job.company,
    companyId,
    locationRaw: job.location,
    url: job.url,
    descriptionHtml: job.descriptionHtml,
    descriptionText: text,
    postedAt: job.postedAt,
    lastSeenAt: now,
    closedAt: null, // we just saw it, so it is open
    ...parseJob({ ...job, text }),
  };
}

const keyOf = (job: { companyName: string; externalId: string }) =>
  JSON.stringify([job.companyName, job.externalId]);

// All jobs in one call must come from the same source.
export async function saveJobs(
  db: Database,
  source: RawJob["source"],
  rawJobs: RawJob[],
  companyId: number | null = null,
): Promise<{ new: number; updated: number; changed: number }> {
  const now = new Date();
  // A page can list the same job twice, so we keep one of each.
  const rows = [
    ...new Map(rawJobs.map((job) => toRow(job, companyId, now)).map((row) => [keyOf(row), row])).values(),
  ];
  if (rows.length === 0) return { new: 0, updated: 0, changed: 0 };

  const saved = await db
    .select({
      companyName: jobs.companyName,
      externalId: jobs.externalId,
      city: jobs.city,
      isSoftware: jobs.isSoftware,
      minHours: jobs.minHours,
      maxHours: jobs.maxHours,
      germanLevel: jobs.germanLevel,
    })
    .from(jobs)
    .where(
      and(
        eq(jobs.source, source),
        inArray(jobs.externalId, rows.map((row) => row.externalId)),
      ),
    );
  const savedByKey = new Map(saved.map((job) => [keyOf(job), job]));

  const columns = getTableColumns(jobs);
  await db
    .insert(jobs)
    .values(rows)
    .onConflictDoUpdate({
      target: [jobs.source, jobs.companyName, jobs.externalId],
      // "excluded" is SQL's name for the row we just tried to insert.
      set: Object.fromEntries(
        refreshed.map((key) => [key, sql`excluded.${sql.identifier(columns[key].name)}`]),
      ),
    });

  // "changed" = we read the post differently now, for example after a better rule.
  let updated = 0;
  let changed = 0;
  for (const row of rows) {
    const old = savedByKey.get(keyOf(row));
    if (!old) continue;
    updated += 1;
    if (
      old.city !== row.city ||
      old.isSoftware !== row.isSoftware ||
      old.minHours !== row.minHours ||
      old.maxHours !== row.maxHours ||
      old.germanLevel !== row.germanLevel
    ) {
      changed += 1;
    }
  }
  return { new: rows.length - updated, updated, changed };
}
