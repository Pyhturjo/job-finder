"use client";

import { useOptimistic, useTransition } from "react";
import { changeStatus } from "@/app/jobs/actions";
import { type JobStatus, statusLabels } from "@/lib/labels";

const statuses = Object.keys(statusLabels) as JobStatus[];

export function StatusForm({
  jobId,
  status,
  jobTitle,
}: {
  jobId: number;
  status: JobStatus;
  jobTitle: string;
}) {
  const [isSaving, startSaving] = useTransition();
  // Shows the new choice at once. If saving fails, the old one comes back.
  const [shown, setShown] = useOptimistic(status);

  function save(newStatus: string) {
    const form = new FormData();
    form.set("jobId", String(jobId));
    form.set("status", newStatus);
    startSaving(async () => {
      setShown(newStatus as JobStatus);
      await changeStatus(form);
    });
  }

  return (
    <label className="inline-block text-sm">
      <span className="sr-only">Status for {jobTitle}</span>
      <select
        value={shown}
        disabled={isSaving}
        onChange={(event) => save(event.target.value)}
        className="rounded-md border border-slate-400 bg-white px-2 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        {statuses.map((value) => (
          <option key={value} value={value}>
            {statusLabels[value]}
          </option>
        ))}
      </select>
    </label>
  );
}
