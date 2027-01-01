"use client";

import { useActionState } from "react";
import { deleteEverything } from "@/app/settings/actions";
import { Icon } from "./icons";
import { dangerButtonStyle, fieldStyle, labelStyle } from "./styles";

export function DeleteDataForm() {
  const [state, action, isDeleting] = useActionState(deleteEverything, null);

  return (
    <form action={action} className="mt-3 max-w-sm space-y-3">
      <label className={labelStyle}>
        Type DELETE to confirm
        <input
          type="text"
          name="confirm"
          autoComplete="off"
          required
          className={`${fieldStyle} font-normal`}
        />
      </label>
      <button type="submit" disabled={isDeleting} className={dangerButtonStyle}>
        <Icon name="bin" className="size-4" />
        {isDeleting ? "Deleting..." : "Delete everything"}
      </button>
      <p role="status" className={state?.isError ? "problem" : ""}>
        {!isDeleting && state?.message}
      </p>
    </form>
  );
}
