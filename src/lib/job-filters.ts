import { z } from "zod";
import { applicationStatuses, jobSources, languageLevels, workplaces } from "@/db/schema";

export const shownJobs = ["software", "student", "internship", "all", "hidden"] as const;
export const germanFilters = ["none", ...languageLevels, "unknown"] as const;
export const workplaceFilters = [...workplaces, "unknown"] as const;
export const hourFilters = ["10", "15", "20"] as const;

// A wrong value in the page address is ignored, so an old link still works.
const choice = <const T extends readonly [string, ...string[]]>(values: T) =>
  z.enum(values).optional().catch(undefined);
const words = z.string().trim().max(100).optional().catch(undefined);

const filterSchema = z.object({
  q: words,
  show: z.enum(shownJobs).catch("software").default("software"),
  status: choice(applicationStatuses),
  city: words,
  workplace: choice(workplaceFilters),
  german: choice(germanFilters),
  hours: choice(hourFilters),
  skill: words,
  source: choice(jobSources),
  fit: choice(["yes"]),
  old: choice(["yes"]),
  page: z.coerce.number().int().min(1).max(10_000).catch(1).default(1),
});

export type JobFilters = z.infer<typeof filterSchema>;
type SearchParams = Record<string, string | string[] | undefined>;

export function readFilters(params: SearchParams): JobFilters {
  // "?city=Berlin&city=Bonn" gives a list. We use the first one. An empty
  // choice in the form arrives as "", which means "any".
  const single = Object.entries(params)
    .map(([key, value]) => [key, Array.isArray(value) ? value[0] : value])
    .filter(([, value]) => value);
  return filterSchema.parse(Object.fromEntries(single));
}

// Makes the page address for these filters, for example "/jobs?city=Berlin".
export function jobsUrl(filters: Partial<JobFilters>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const isDefault = (key === "show" && value === "software") || (key === "page" && value === 1);
    if (value && !isDefault) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `/jobs?${query}` : "/jobs";
}

export function countActiveFilters({ q: _q, page: _page, show, ...rest }: JobFilters): number {
  return Object.values(rest).filter(Boolean).length + (show === "software" ? 0 : 1);
}
