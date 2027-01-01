import { z } from "zod";
import { cvLanguageLevels, type cvKinds } from "@/db/schema";
import { parseMonth } from "./months";

export type CvKind = (typeof cvKinds)[number];
type Field = "organisation" | "months" | "details" | "skills" | "links" | "level";

type KindInfo = {
  heading: string;
  add: string; // the text of the "add" button
  help: string;
  titleLabel: string | null; // null: this part has no title to fill in
  titleExample?: string;
  organisationLabel?: string;
  detailsLabel?: string;
  detailsExample?: string;
  fields: readonly Field[];
  required: readonly Field[];
};

// One entry for each part of the CV. The pages, the form and the checks all
// read this list, so a change here changes them all.
export const cvParts: Record<CvKind, KindInfo> = {
  summary: {
    heading: "About me",
    add: "Write about me",
    help: "Two or three sentences: what you study, what you can do and what you look for.",
    titleLabel: null,
    detailsLabel: "About me",
    detailsExample: "Computer science student who builds web apps with Python.",
    fields: ["details"],
    required: ["details"],
  },
  education: {
    heading: "Education",
    add: "Add education",
    help: "Your degrees and your school, the newest first.",
    titleLabel: "Degree or course",
    titleExample: "B.Sc. Computer Science",
    organisationLabel: "University or school",
    detailsLabel: "Details",
    detailsExample: "Final grade\nImportant courses\nThesis topic",
    fields: ["organisation", "months", "details", "links"],
    required: ["organisation"],
  },
  project: {
    heading: "Projects",
    add: "Add a project",
    help: "What you built for university, for a course or for yourself. Without much work experience, this is the most important part.",
    titleLabel: "Project name",
    titleExample: "Library app",
    organisationLabel: "Made for (optional)",
    detailsLabel: "What you did",
    detailsExample: "Built the login and the search\nWrote tests for the important parts",
    fields: ["organisation", "months", "details", "skills", "links"],
    required: ["details"],
  },
  experience: {
    heading: "Work experience",
    add: "Add work experience",
    help: "Jobs, internships and volunteer work. Jobs outside software count too.",
    titleLabel: "Your job",
    titleExample: "Intern",
    organisationLabel: "Company",
    detailsLabel: "What you did",
    detailsExample: "One task or result on each line",
    fields: ["organisation", "months", "details", "skills", "links"],
    required: ["organisation"],
  },
  skill: {
    heading: "Skills",
    add: "Add skills",
    help: "Put skills of the same type together, for example “Programming languages”.",
    titleLabel: "Name of the group",
    titleExample: "Programming languages",
    fields: ["skills"],
    required: ["skills"],
  },
  language: {
    heading: "Languages",
    add: "Add a language",
    help: "The languages you speak, with your real level.",
    titleLabel: "Language",
    titleExample: "German",
    fields: ["level"],
    required: ["level"],
  },
};

export const levelLabels = {
  A1: "A1", A2: "A2", B1: "B1", B2: "B2", C1: "C1", C2: "C2", native: "Native speaker",
} as const;

const month = z
  .string()
  .trim()
  .refine(
    (text) => !text || parseMonth(text) !== null,
    "Write it like this: 10/2026, or only the year.",
  )
  .transform((text) => parseMonth(text));

// Splits a text into its lines, without empty lines and bullet signs.
const lines = z
  .string()
  .max(10_000, "This text is too long.")
  .transform((text) =>
    text
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*[-•*–]\s+/, "").trim())
      .filter(Boolean),
  );

// "python, React, Python" becomes ["python", "React"].
const names = z
  .string()
  .max(2000, "This list is too long.")
  .transform((text) => {
    const unique = new Map<string, string>();
    for (const name of text.split(/[,;\n]/).map((part) => part.trim())) {
      if (name && !unique.has(name.toLowerCase())) unique.set(name.toLowerCase(), name);
    }
    return [...unique.values()];
  });

const httpsLinks = lines.refine(
  (links) => links.every((link) => z.url({ protocol: /^https$/ }).safeParse(link).success),
  "Each link must start with https://",
);

// Every field arrives as text. A part that has no such field gets an empty one.
export const cvFieldNames = [
  "title", "organisation", "startMonth", "endMonth", "details", "skills", "links", "level",
] as const;

const allFields = z.object({
  title: z.string().trim().max(200, "This is too long."),
  organisation: z
    .string()
    .trim()
    .max(200, "This is too long.")
    .transform((text) => text || null),
  startMonth: month,
  endMonth: month,
  details: lines,
  skills: names,
  links: httpsLinks,
  level: z.enum(["", ...cvLanguageLevels]).transform((level) => level || null),
});

// A year without a month can only be compared with the other year.
function isBefore(first: string, second: string): boolean {
  const length = Math.min(first.length, second.length);
  return first.slice(0, length) < second.slice(0, length);
}

export type CvInput = z.infer<typeof allFields>;

export function readCvForm(kind: CvKind, values: Record<string, string>) {
  const { titleLabel, fields, required, heading } = cvParts[kind];
  const used = new Set<string>([
    ...(titleLabel ? ["title"] : []),
    ...fields.flatMap((field) => (field === "months" ? ["startMonth", "endMonth"] : [field])),
  ]);
  const text = Object.fromEntries(
    cvFieldNames.map((name) => [name, used.has(name) ? (values[name] ?? "") : ""]),
  );

  return allFields
    .superRefine((input, context) => {
      const problem = (path: string, message: string) =>
        context.addIssue({ code: "custom", path: [path], message });

      if (titleLabel && !input.title) problem("title", "Please fill this in.");
      for (const field of required) {
        const value = input[field as keyof CvInput];
        if (!value || value.length === 0) problem(field, "Please fill this in.");
      }
      if (input.startMonth && input.endMonth && isBefore(input.endMonth, input.startMonth)) {
        problem("endMonth", "The end must not be before the start.");
      }
    })
    .transform((input) => ({ ...input, title: titleLabel ? input.title : heading }))
    .safeParse(text);
}

const monthFormat = new Intl.DateTimeFormat("en-GB", {
  month: "short", year: "numeric", timeZone: "UTC",
});
const formatMonth = (text: string) =>
  text.length === 4 ? text : monthFormat.format(new Date(`${text}-01T00:00:00Z`));

// "Oct 2024 – today". An end without a start, such as the year of a degree, is
// one date.
export function formatPeriod(start: string | null, end: string | null): string | null {
  if (!start || start === end) return end && formatMonth(end);
  return `${formatMonth(start)} – ${end ? formatMonth(end) : "today"}`;
}
