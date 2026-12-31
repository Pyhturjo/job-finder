"use client";

import Link from "next/link";
import { type ReactNode, useActionState } from "react";
import { type CvFormState, saveCvEntry } from "@/app/cv/actions";
import { type CvKind, cvParts, levelLabels } from "@/lib/cv";
import type { CvItem } from "@/server/cv";
import { buttonStyle, fieldStyle, hintStyle, labelStyle, linkStyle } from "./styles";

function toValues(item: CvItem | undefined): Record<string, string> {
  return {
    title: item?.title ?? "",
    organisation: item?.organisation ?? "",
    startMonth: item?.startMonth ?? "",
    endMonth: item?.endMonth ?? "",
    details: item?.details.join("\n") ?? "",
    skills: item?.skills.join(", ") ?? "",
    links: item?.links.join("\n") ?? "",
    level: item?.level ?? "",
  };
}

// A label, a field, a hint and an error that belong together.
function Field({
  name,
  label,
  hint,
  state,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  state: CvFormState;
  children: (props: object) => ReactNode;
}) {
  const error = state?.errors[name]?.[0];
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={name} className={labelStyle}>
        {label}
      </label>
      {children({
        id: name,
        name,
        className: fieldStyle,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${name}-hint`} className={`mt-1 ${hintStyle}`}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function CvForm({ kind, item }: { kind: CvKind; item?: CvItem }) {
  const [state, action, isSaving] = useActionState(saveCvEntry, null);
  const values = state?.values ?? toValues(item);
  const part = cvParts[kind];
  const has = (field: (typeof part.fields)[number]) => part.fields.includes(field);
  const isRequired = (field: (typeof part.fields)[number]) => part.required.includes(field);

  return (
    <form action={action} key={JSON.stringify(state)} className="space-y-4">
      <input type="hidden" name="kind" value={kind} />
      {item && <input type="hidden" name="itemId" value={item.id} />}

      {part.titleLabel && (
        <Field name="title" label={part.titleLabel} state={state}>
          {(props) => (
            <input
              {...props}
              type="text"
              required
              maxLength={200}
              defaultValue={values.title}
              placeholder={part.titleExample}
            />
          )}
        </Field>
      )}
      {has("organisation") && (
        <Field name="organisation" label={part.organisationLabel ?? ""} state={state}>
          {(props) => (
            <input
              {...props}
              type="text"
              required={isRequired("organisation")}
              maxLength={200}
              defaultValue={values.organisation}
            />
          )}
        </Field>
      )}
      {has("level") && (
        <Field
          name="level"
          label="Level"
          hint="Choose the level you can show in an interview or with a certificate."
          state={state}
        >
          {(props) => (
            <select {...props} required defaultValue={values.level}>
              <option value="">Choose a level</option>
              {Object.entries(levelLabels).map(([level, label]) => (
                <option key={level} value={level}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      {has("months") && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="startMonth" label="Start (optional)" state={state}>
            {(props) => (
              <input {...props} type="month" placeholder="2024-10" defaultValue={values.startMonth} />
            )}
          </Field>
          <Field
            name="endMonth"
            label="End"
            hint="Leave this empty if you are still doing it."
            state={state}
          >
            {(props) => (
              <input {...props} type="month" placeholder="2026-09" defaultValue={values.endMonth} />
            )}
          </Field>
        </div>
      )}
      {has("details") && (
        <Field
          name="details"
          label={`${part.detailsLabel}${isRequired("details") ? "" : " (optional)"}`}
          hint={
            kind === "summary"
              ? undefined
              : "One point on each line. Write only what is true, and use numbers you can explain."
          }
          state={state}
        >
          {(props) => (
            <textarea
              {...props}
              rows={6}
              required={isRequired("details")}
              maxLength={10_000}
              defaultValue={values.details}
              placeholder={part.detailsExample}
            />
          )}
        </Field>
      )}
      {has("skills") && (
        <Field
          name="skills"
          label={isRequired("skills") ? "Skills" : "Skills you used (optional)"}
          hint="With a comma between them. Add only skills you can talk about in an interview."
          state={state}
        >
          {(props) => (
            <input
              {...props}
              type="text"
              required={isRequired("skills")}
              maxLength={2000}
              defaultValue={values.skills}
              placeholder="Python, SQL, Git"
            />
          )}
        </Field>
      )}
      {has("links") && (
        <Field name="links" label="Links (optional)" hint="One link on each line." state={state}>
          {(props) => (
            <textarea
              {...props}
              rows={2}
              defaultValue={values.links}
              placeholder="https://github.com/..."
            />
          )}
        </Field>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={isSaving} className={buttonStyle}>
          {isSaving ? "Saving..." : "Save"}
        </button>
        <Link href={`/cv#${kind}`} className={linkStyle}>
          Cancel
        </Link>
        <p role="status" className="text-red-700">
          {!isSaving && state?.message}
        </p>
      </div>
    </form>
  );
}
