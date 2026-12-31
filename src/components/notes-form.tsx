"use client";

import { useActionState } from "react";
import { changeNotes } from "@/app/jobs/actions";
import { fieldStyle, labelStyle, quietButtonStyle } from "./styles";

export function NotesForm({ jobId, notes }: { jobId: number; notes: string }) {
  const [state, action, isSaving] = useActionState(changeNotes, null);

  return (
    <form action={action}>
      <input type="hidden" name="jobId" value={jobId} />
      <label className={labelStyle}>
        My notes
        <textarea
          name="notes"
          rows={5}
          maxLength={20_000}
          defaultValue={state?.notes ?? notes}
          className={`${fieldStyle} font-normal`}
        />
      </label>
      <div className="mt-2 flex items-center gap-3">
        <button type="submit" disabled={isSaving} className={quietButtonStyle}>
          {isSaving ? "Saving..." : "Save notes"}
        </button>
        <p
          role="status"
          className={`text-sm ${state?.isError ? "text-red-700" : "text-slate-600"}`}
        >
          {!isSaving && state?.message}
        </p>
      </div>
    </form>
  );
}
