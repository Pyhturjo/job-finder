"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { changeStatus } from "@/app/jobs/actions";
import { boardColumns, endedStatuses, hasNoReply } from "@/lib/board";
import { type JobStatus, statusLabels } from "@/lib/labels";
import type { BoardJob } from "@/server/jobs";
import { statusColors } from "./job-facts";
import { StatusForm } from "./status-form";
import { linkStyle } from "./styles";

// The server counts the days, so that the page looks the same everywhere.
type Job = BoardJob & { days: number | null };

const emptyTexts = {
  saved: "Press Save on a job you like, and it appears here.",
  applied: "Drag a job here when you have sent your application.",
  interviewing: "Good luck!",
  offer: "It will come.",
} as const;

function daysText(days: number | null): string {
  if (days === null) return "";
  return days === 0 ? "since today" : `for ${days} ${days === 1 ? "day" : "days"}`;
}

export function JobBoard({ jobs }: { jobs: Job[] }) {
  // Shows the new place at once. If saving fails, the job goes back.
  const [shown, moveShown] = useOptimistic(
    jobs,
    (all, { jobId, status }: { jobId: number; status: JobStatus }) =>
      all.map((job) => (job.jobId === jobId ? { ...job, status, days: 0 } : job)),
  );
  const [isSaving, startSaving] = useTransition();
  const [over, setOver] = useState<JobStatus | null>(null);
  const [problem, setProblem] = useState("");

  function drop(jobId: number, status: JobStatus) {
    setOver(null);
    const job = shown.find((other) => other.jobId === jobId);
    if (!job || job.status === status) return;
    const form = new FormData();
    form.set("jobId", String(jobId));
    form.set("status", status);
    setProblem("");
    startSaving(async () => {
      moveShown({ jobId, status });
      try {
        await changeStatus(form);
      } catch {
        setProblem(`“${job.title}” could not be moved. Try again.`);
      }
    });
  }

  const card = (job: Job) => (
    <li
      key={job.jobId}
      draggable={!isSaving}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", String(job.jobId));
        event.dataTransfer.effectAllowed = "move";
      }}
      className="rounded-xl border border-line bg-white p-3 shadow-card lg:cursor-grab"
    >
      <Link
        href={`/jobs/${job.jobId}`}
        draggable={false}
        className={`line-clamp-3 break-words ${linkStyle}`}
      >
        {job.title}
      </Link>
      <p className="mt-1 text-sm break-words text-muted">
        {[job.companyName, job.city].filter(Boolean).join(", ")}
      </p>
      {hasNoReply(job.status, job.days) ? (
        <p className="mt-2 w-fit rounded-md bg-rose-100 px-2 py-1 text-sm font-medium text-rose-900">
          No reply for {job.days} days
        </p>
      ) : (
        <p className="mt-1 text-sm text-muted">
          {statusLabels[job.status]} {daysText(job.days)}
        </p>
      )}
      {job.closedAt && <p className="mt-1 text-sm text-red-700">The post is closed.</p>}
      <div className="mt-2">
        {/* The key gives the menu the new status after a drag. */}
        <StatusForm key={job.status} jobId={job.jobId} status={job.status} jobTitle={job.title} />
      </div>
    </li>
  );

  const ended = shown.filter((job) => endedStatuses.includes(job.status));
  return (
    <>
      <p role="alert" className="text-red-700 not-empty:mb-4">
        {problem}
      </p>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 lg:items-start">
        {boardColumns.map((status) => {
          const here = shown.filter((job) => job.status === status);
          return (
            <section
              key={status}
              aria-labelledby={`column-${status}`}
              onDragOver={(event) => {
                event.preventDefault();
                setOver(status);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                drop(Number(event.dataTransfer.getData("text/plain")), status);
              }}
              className={`min-w-0 rounded-2xl border-2 p-3 lg:min-h-96 ${
                over === status ? "border-brand bg-brand-soft" : "border-transparent bg-slate-200/50"
              }`}
            >
              <h2
                id={`column-${status}`}
                className={`w-fit rounded-full border px-3 py-1 text-sm font-semibold ${statusColors[status]}`}
              >
                {statusLabels[status]} ({here.length})
              </h2>
              {here.length > 0 ? (
                <ul className="mt-3 space-y-3">{here.map(card)}</ul>
              ) : (
                <p className="mt-3 text-sm text-muted">{emptyTexts[status]}</p>
              )}
            </section>
          );
        })}
      </div>
      {ended.length > 0 && (
        <details className="mt-6">
          <summary className="w-fit cursor-pointer font-semibold">
            Rejected or withdrawn ({ended.length})
          </summary>
          <ul className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-4">{ended.map(card)}</ul>
        </details>
      )}
    </>
  );
}
