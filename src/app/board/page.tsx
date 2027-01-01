import type { Metadata } from "next";
import Link from "next/link";
import { JobBoard } from "@/components/job-board";
import { PageFrame } from "@/components/page-frame";
import { buttonStyle, cardStyle } from "@/components/styles";
import { hasNoReply, NO_REPLY_DAYS } from "@/lib/board";
import { daysSince } from "@/lib/labels";
import { listApplications } from "@/server/jobs";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Application board" };

export default async function BoardPage() {
  const rows = await listApplications(await getPageDb());
  const jobs = rows.map((row) => ({ ...row, days: row.since && daysSince(row.since) }));
  const waiting = jobs.filter((job) => hasNoReply(job.status, job.days)).length;

  return (
    <PageFrame
      title="Application board"
      intro="Drag a job to another column with the mouse, or use the menu on its card."
    >
      {waiting > 0 && (
        <p className="mb-4 max-w-2xl rounded-lg bg-rose-100 px-4 py-3 text-rose-900">
          {waiting === 1 ? "One application has" : `${waiting} applications have`} no reply for{" "}
          {NO_REPLY_DAYS} days or more. Write to the company once, or move it to Rejected.
        </p>
      )}
      {jobs.length > 0 ? (
        <JobBoard jobs={jobs} />
      ) : (
        <div className={cardStyle}>
          <p className="mb-4">No jobs here yet. Save a job you like, and it appears on the board.</p>
          <Link href="/jobs" className={buttonStyle}>
            Find jobs
          </Link>
        </div>
      )}
    </PageFrame>
  );
}
