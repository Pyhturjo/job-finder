"use client";

import { useActionState } from "react";
import { addJob } from "@/app/add/actions";
import { buttonStyle, fieldStyle, labelStyle } from "./styles";

const lines = [
  { name: "title", label: "Job title", required: true },
  { name: "company", label: "Company", required: true },
  { name: "location", label: "City (optional)", required: false },
  { name: "url", label: "Link to the post (optional, starts with https://)", required: false },
];

export function AddJobForm() {
  const [state, action, isSaving] = useActionState(addJob, null);

  function errorFor(name: string) {
    const error = state?.errors[name]?.[0];
    return error && (
      <span id={`${name}-error`} className="mt-1 block text-sm font-normal text-red-700">
        {error}
      </span>
    );
  }
  const fieldProps = (name: string) => ({
    name,
    defaultValue: state?.values[name] ?? "",
    className: `${fieldStyle} font-normal`,
    "aria-invalid": Boolean(state?.errors[name]),
    "aria-describedby": state?.errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form action={action} className="max-w-2xl space-y-4">
      {lines.map(({ name, label, required }) => (
        <label key={name} className={labelStyle}>
          {label}
          <input type="text" required={required} {...fieldProps(name)} />
          {errorFor(name)}
        </label>
      ))}
      <label className={labelStyle}>
        Text of the post
        <textarea rows={12} required {...fieldProps("description")} />
        {errorFor("description")}
      </label>
      {state && (
        <p role="alert" className="text-red-700">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={isSaving} className={buttonStyle}>
        {isSaving ? "Saving..." : "Save job"}
      </button>
    </form>
  );
}
