import { eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import { applicationEvents, applications, jobs } from "@/db/schema";
import type { JobStatus } from "@/lib/labels";

// Changes the status and writes the change to the history. A transaction makes
// sure that both happen, or neither of them.
export async function setStatus(db: Database, jobId: number, status: JobStatus): Promise<void> {
  await db.transaction(async (tx) => {
    const [saved] = await tx
      .select()
      .from(applications)
      .where(eq(applications.jobId, jobId))
      .for("update");
    const oldStatus = saved?.status ?? "new";
    if (oldStatus === status) return;

    const now = new Date();
    // Keep the first day you applied, also when you change the status later.
    const appliedAt = saved?.appliedAt ?? (status === "applied" ? now : null);
    const [application] = await tx
      .insert(applications)
      .values({ jobId, status, appliedAt })
      .onConflictDoUpdate({ target: applications.jobId, set: { status, appliedAt } })
      .returning({ id: applications.id });
    await tx.insert(applicationEvents).values({
      applicationId: application.id,
      fromStatus: oldStatus,
      toStatus: status,
      happenedAt: now,
    });
  });
}

export async function saveNotes(db: Database, jobId: number, notes: string): Promise<void> {
  await db
    .insert(applications)
    .values({ jobId, notes })
    .onConflictDoUpdate({ target: applications.jobId, set: { notes } });
}

export async function setHidden(db: Database, jobId: number, hidden: boolean): Promise<void> {
  await db.update(jobs).set({ hidden }).where(eq(jobs.id, jobId));
}
