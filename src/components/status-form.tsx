"use client";

import { useOptimistic, useTransition } from "react";
import { changeStatus } from "@/app/jobs/actions";
import { type JobStatus, statusLabels } from "@/lib/labels";
import { Icon } from "./icons";
import { statusColors } from "./job-facts";
import { focusStyle, quietButtonStyle } from "./styles";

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

  function save(newStatus: JobStatus) {
    const form = new FormData();
    form.set("jobId", String(jobId));
    form.set("status", newStatus);
    startSaving(async () => {
      setShown(newStatus);
      await changeStatus(form);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-sm">
        <span className="sr-only">Status for {jobTitle}</span>
        <select
          value={shown}
          disabled={isSaving}
          onChange={(event) => save(event.target.value as JobStatus)}
          className={`min-h-11 rounded-lg border px-3 font-medium ${statusColors[shown]} ${focusStyle}`}
        >
          {statuses.map((value) => (
            <option key={value} value={value} className="bg-white text-ink">
              {statusLabels[value]}
            </option>
          ))}
        </select>
      </label>
      {shown === "new" && (
        <button
          type="button"
          disabled={isSaving}
          onClick={() => save("saved")}
          aria-label={`Save ${jobTitle}`}
          className={quietButtonStyle}
        >
          <Icon name="saved" className="size-4" />
          Save
        </button>
      )}
    </div>
  );
}
