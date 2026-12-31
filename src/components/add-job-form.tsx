"use client";

import { type ClipboardEvent, useActionState, useState } from "react";
import { addJob } from "@/app/add/actions";
import { guessPastedJob } from "@/lib/guess-pasted-job";
import { buttonStyle, fieldStyle, labelStyle } from "./styles";

const lines = [
  { name: "title", label: "Job title", required: true },
  { name: "company", label: "Company", required: true },
  { name: "location", label: "City (optional)", required: false },
  { name: "url", label: "Link to the post (optional, starts with https://)", required: false },
];

export function AddJobForm() {
  const [state, action, isSaving] = useActionState(addJob, null);
  const [isFilled, setIsFilled] = useState(false);

  // Fills in the empty fields after you paste a post.
  function fillFromText(event: ClipboardEvent<HTMLTextAreaElement>) {
    const { form } = event.currentTarget;
    const guess = guessPastedJob(event.clipboardData.getData("text"));
    for (const [name, value] of Object.entries(guess)) {
      const field = form?.elements.namedItem(name);
      if (value && field instanceof HTMLInputElement && field.value === "") {
        field.value = value;
        setIsFilled(true);
      }
    }
  }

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
    <form action={action} className="space-y-4">
      <label className={labelStyle}>
        Text of the post
        <textarea
          rows={8}
          required
          onPaste={fillFromText}
          placeholder="Copy the post with its title and company at the top, then paste it here"
          {...fieldProps("description")}
        />
        {errorFor("description")}
      </label>
      {isFilled && (
        <p role="status" className="text-sm rounded-lg bg-brand-soft px-3 py-2 text-brand-dark">
          The fields below were filled in from your text. Please check them.
        </p>
      )}
      {lines.map(({ name, label, required }) => (
        <label key={name} className={labelStyle}>
          {label}
          <input type="text" required={required} {...fieldProps(name)} />
          {errorFor(name)}
        </label>
      ))}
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
