"use client";

import { useActionState } from "react";
import { followCompany } from "@/app/companies/actions";
import { buttonStyle, fieldStyle, labelStyle } from "./styles";

export function FollowCompanyForm() {
  const [state, action, isSaving] = useActionState(followCompany, null);

  return (
    <form action={action} className="max-w-2xl">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <label className={labelStyle}>
          Link to the careers page
          <input
            type="text"
            inputMode="url"
            name="link"
            required
            defaultValue={state?.link}
            placeholder="https://company.jobs.personio.de"
            className={`${fieldStyle} font-normal`}
          />
        </label>
        <label className={labelStyle}>
          Name (optional)
          <input
            type="text"
            name="name"
            defaultValue={state?.name}
            className={`${fieldStyle} font-normal`}
          />
        </label>
      </div>
      <button type="submit" disabled={isSaving} className={`mt-3 ${buttonStyle}`}>
        {isSaving ? "Saving..." : "Follow company"}
      </button>
      <p role="status" className={`mt-2 ${state?.isError ? "text-red-700" : ""}`}>
        {!isSaving && state?.message}
      </p>
    </form>
  );
}
