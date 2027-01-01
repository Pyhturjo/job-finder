"use client";

import { useActionState } from "react";
import { copyToOnline } from "@/app/settings/online/actions";
import { buttonStyle, hintStyle } from "./styles";

export function OnlineForm({ canCopy }: { canCopy: boolean }) {
  const [state, action, isRunning] = useActionState(copyToOnline, null);

  return (
    <>
      {canCopy && !state?.isDone && (
        <form action={action} className="mt-4">
          <button type="submit" disabled={isRunning} className={buttonStyle}>
            {isRunning ? "Copying..." : "Copy my data"}
          </button>
        </form>
      )}
      <p
        role="status"
        className={`mt-2 ${!state || isRunning ? hintStyle : state.isDone ? "font-medium text-emerald-800" : "text-red-700"}`}
      >
        {isRunning ? "This can take a few minutes. Please keep this page open." : state?.message}
      </p>
    </>
  );
}
