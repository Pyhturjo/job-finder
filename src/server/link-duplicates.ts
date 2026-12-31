import { eq, inArray, isNotNull, isNull, or } from "drizzle-orm";
import type { Database } from "@/db/client";
import { applications, jobs } from "@/db/schema";
import { isCompanyPage, isSameJob } from "@/lib/parse/duplicates";

// Finds jobs that came from two sources and links each copy to one main job.
export async function linkDuplicates(db: Database): Promise<void> {
  const rows = await db
    .select({
      id: jobs.id,
      source: jobs.source,
      title: jobs.title,
      companyName: jobs.companyName,
      city: jobs.city,
      mainJobId: jobs.mainJobId,
      applicationId: applications.id,
    })
    .from(jobs)
    .leftJoin(applications, eq(applications.jobId, jobs.id))
    .where(or(isNull(jobs.closedAt), isNotNull(applications.id)))
    .orderBy(jobs.id);

  // Your own status and notes must stay visible, so that job comes first.
  // After that, the company's own page is better than a job board.
  const rank = (job: (typeof rows)[number]) =>
    (job.applicationId === null ? 2 : 0) + (isCompanyPage(job.source) ? 0 : 1);
  const byRank = [...rows].sort((a, b) => rank(a) - rank(b) || a.id - b.id);

  // Only jobs in the same city can be the same, so we compare inside each city.
  const mainJobs = new Map<string, typeof rows>();
  const newMain = new Map<number, number | null>();
  for (const job of byRank) {
    const inCity = mainJobs.get(job.city ?? "") ?? [];
    mainJobs.set(job.city ?? "", inCity);

    // A job with its own notes is never folded into another one.
    const main = job.applicationId === null && inCity.find((other) => isSameJob(job, other));
    newMain.set(job.id, main ? main.id : null);
    if (!main) inCity.push(job);
  }

  await db.transaction(async (tx) => {
    const changed = rows.filter((job) => newMain.get(job.id) !== job.mainJobId);
    const byMain = Map.groupBy(changed, (job) => newMain.get(job.id) ?? null);
    for (const [mainJobId, copies] of byMain) {
      await tx
        .update(jobs)
        .set({ mainJobId })
        .where(inArray(jobs.id, copies.map((job) => job.id)));
    }
  });
}
