import type { Database } from "@/db/client";
import {
  applicationEvents, applications, companies, coverLetters, cvItems, cvVersions, fetchRuns, jobs,
  profile,
} from "@/db/schema";

export async function exportData(db: Database) {
  return {
    exportedAt: new Date(),
    profile: await db.select().from(profile),
    cvItems: await db.select().from(cvItems),
    cvVersions: await db.select().from(cvVersions),
    coverLetters: await db.select().from(coverLetters),
    companies: await db.select().from(companies),
    jobs: await db.select().from(jobs),
    applications: await db.select().from(applications),
    applicationEvents: await db.select().from(applicationEvents),
    fetchRuns: await db.select().from(fetchRuns),
  };
}

// Deletes everything or, if something goes wrong, nothing.
export async function deleteAllData(db: Database): Promise<void> {
  await db.transaction(async (tx) => {
    for (const table of [
      cvVersions, coverLetters, applicationEvents, applications, jobs, companies, fetchRuns, cvItems, profile,
    ]) {
      await tx.delete(table);
    }
  });
}
