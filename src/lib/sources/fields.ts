import { z } from "zod";
import type { RawJob } from "./types";

// Field checks that several job sources share.
export const filledText = z.string().trim().min(1);
export const httpsLink = z.url({ protocol: /^https$/ });

export const dateText = z
  .string()
  // Recruitee writes "2026-12-31 08:41:59 UTC".
  .transform((text) => new Date(text.replace(/^(\S+) (\S+) UTC$/, "$1T$2Z")))
  .refine((date) => !Number.isNaN(date.getTime()));

// Joins the filled-in values, for example "working_student, part-time".
export function joinText(...values: (string | null | undefined)[]): string | null {
  return values.filter(Boolean).join(", ") || null;
}

export function filledOnly(...values: (string | null | undefined)[]): string[] {
  return values.filter((value): value is string => Boolean(value));
}

// Job systems write "On-site", "OnSite" or "onsite".
export function readWorkplaceField(type: string | null | undefined): RawJob["workplace"] {
  const name = type?.toLowerCase().replace(/[^a-z]/g, "");
  return name === "remote" || name === "hybrid" || name === "onsite" ? name : null;
}
