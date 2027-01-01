import { and, eq, getTableColumns, inArray, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import { jobs } from "@/db/schema";
import { parseJob } from "@/lib/parse";
import { htmlToText } from "@/lib/parse/html";
import { readNiceSkills } from "@/lib/parse/nice-skills";
import type { RawJob } from "@/lib/sources/types";

type NewJob = typeof jobs.$inferInsert;

// When a job is already saved, only these columns get new values. Everything
// else stays, such as "hidden" and the day we first saw the job.
const refreshed = [
  "companyId", "title", "locationRaw", "city", "workplace", "url", "descriptionHtml", "descriptionText",
  "language", "jobKind", "isSoftware", "minHours", "maxHours", "germanLevel", "germanSource",
  "needsEnrolment", "minSemestersLeft", "skills", "niceSkills", "postedAt", "deadlineAt", "lastSeenAt",
  "closedAt",
] as const satisfies (keyof NewJob)[];

function toRow(job: RawJob, companyId: number | null, now: Date): NewJob {
  const text = htmlToText(job.descriptionHtml);
  const facts = parseJob({ ...job, text });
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
    ...facts,
    niceSkills: readNiceSkills(job.title, job.descriptionHtml, facts.skills),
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
): Promise<{ new: number; updated: number }> {
  const now = new Date();
  // A page can list the same job twice, so we keep one of each.
  const rows = [
    ...new Map(rawJobs.map((job) => toRow(job, companyId, now)).map((row) => [keyOf(row), row])).values(),
  ];
  if (rows.length === 0) return { new: 0, updated: 0 };

  const saved = await db
    .select({ companyName: jobs.companyName, externalId: jobs.externalId })
    .from(jobs)
    .where(
      and(
        eq(jobs.source, source),
        inArray(jobs.externalId, rows.map((row) => row.externalId)),
      ),
    );
  const savedKeys = new Set(saved.map(keyOf));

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

  const updated = rows.filter((row) => savedKeys.has(keyOf(row))).length;
  return { new: rows.length - updated, updated };
}
