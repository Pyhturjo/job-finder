import type { ReactNode } from "react";
import { type CvKind, cvParts, levelLabels } from "@/lib/cv";
import { fieldStyle, hintStyle, labelStyle } from "./styles";

type Errors = Record<string, string[] | undefined>;

// A label, a field, a hint and an error that belong together.
function Field({
  name,
  label,
  hint,
  idPrefix,
  errors,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  idPrefix: string;
  errors: Errors;
  children: (props: object) => ReactNode;
}) {
  const error = errors[name]?.[0];
  const id = `${idPrefix}${name}`;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={id} className={labelStyle}>
        {label}
      </label>
      {children({
        id,
        name,
        className: fieldStyle,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className={`mt-1 ${hintStyle}`}>
          {hint}
        </p>
      )}
    </div>
  );
}

// All fields of one part of the CV. "idPrefix" is for pages with many forms.
export function CvFields({
  kind,
  values,
  errors = {},
  idPrefix = "",
}: {
  kind: CvKind;
  values: Record<string, string>;
  errors?: Errors;
  idPrefix?: string;
}) {
  const part = cvParts[kind];
  const shared = { errors, idPrefix };
  const has = (field: (typeof part.fields)[number]) => part.fields.includes(field);
  const isRequired = (field: (typeof part.fields)[number]) => part.required.includes(field);

  return (
    <>
      {part.titleLabel && (
        <Field name="title" label={part.titleLabel} {...shared}>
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
        <Field name="organisation" label={part.organisationLabel ?? ""} {...shared}>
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
          {...shared}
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
          <Field name="startMonth" label="Start (optional)" hint="Month and year, or only the year." {...shared}>
            {(props) => (
              <input {...props} type="text" placeholder="10/2024" defaultValue={values.startMonth} />
            )}
          </Field>
          <Field
            name="endMonth"
            label="End"
            hint="Leave this empty if you are still doing it."
            {...shared}
          >
            {(props) => (
              <input {...props} type="text" placeholder="09/2026" defaultValue={values.endMonth} />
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
          {...shared}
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
          {...shared}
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
        <Field name="links" label="Links (optional)" hint="One link on each line." {...shared}>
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
    </>
  );
}
