"use client";

import { useActionState } from "react";
import { saveContact } from "@/app/cv/contact/actions";
import type { Profile } from "@/server/profile";
import { buttonStyle, fieldStyle, hintStyle, labelStyle } from "./styles";

export function ContactForm({ profile }: { profile: Profile }) {
  const [state, action, isSaving] = useActionState(saveContact, null);
  const values: Record<string, string> = state?.values ?? {
    fullName: profile.fullName ?? "",
    email: profile.email ?? "",
    phone: profile.phone ?? "",
    address: profile.address ?? "",
    links: profile.links.join("\n"),
    availableFrom: profile.availableFrom ?? "",
    workPermit: profile.workPermit ?? "",
  };
  const field = (name: string, label: string, extra = {}) => (
    <label className={labelStyle}>
      {label}
      <input
        name={name}
        defaultValue={values[name]}
        className={`${fieldStyle} font-normal`}
        {...extra}
      />
    </label>
  );

  return (
    <form action={action} key={JSON.stringify(values)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("fullName", "Full name", { required: true, autoComplete: "name" })}
        {field("email", "Email", { type: "email", autoComplete: "email" })}
        {field("phone", "Phone, with the country code", { type: "tel", autoComplete: "tel" })}
        {field("availableFrom", "I can start on", { type: "date" })}
      </div>
      {field("address", "Address, or only your city", { autoComplete: "street-address" })}
      <label className={labelStyle}>
        Permission to work in Germany
        <select
          name="workPermit"
          defaultValue={values.workPermit}
          aria-describedby="permit-hint"
          className={`${fieldStyle} font-normal`}
        >
          <option value="">Not set</option>
          <option value="not_yet">I don&apos;t have it yet</option>
          <option value="student">Student residence permit (140 full or 280 half days a year)</option>
          <option value="unrestricted">No limits, for example as an EU citizen</option>
        </select>
      </label>
      <p id="permit-hint" className={hintStyle}>
        Choose only what your residence permit really says. Without a permit, the CV says nothing
        about it.
      </p>
      <label className={labelStyle}>
        Links, one on each line
        <textarea
          name="links"
          rows={3}
          defaultValue={values.links}
          aria-describedby="links-hint"
          className={`${fieldStyle} font-normal`}
        />
      </label>
      <p id="links-hint" className={hintStyle}>
        For example your GitHub page. Each link must start with https://
      </p>
      <button type="submit" disabled={isSaving} className={buttonStyle}>
        {isSaving ? "Saving..." : "Save contact details"}
      </button>
      <p role="status" className={state?.isError ? "text-red-700" : ""}>
        {!isSaving && state?.message}
      </p>
    </form>
  );
}
