import { z } from "zod";
import { applicationStatuses, jobSources, languageLevels, workplaces } from "@/db/schema";

export const shownJobs = ["software", "student", "internship", "all", "hidden"] as const;
export const germanFilters = ["none", ...languageLevels, "unknown"] as const;
export const workplaceFilters = [...workplaces, "unknown"] as const;
export const hourFilters = ["10", "15", "20"] as const;
// Days since the job was posted. No choice means the last 60 days.
export const postedFilters = ["1", "3", "7", "14", "30", "any"] as const;
export const languageFilters = ["en", "de", "unknown"] as const;
export const sortOrders = ["newest", "match", "oldest", "german", "company"] as const;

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
  language: choice(languageFilters),
  posted: choice(postedFilters),
  sort: z.enum(sortOrders).catch("newest").default("newest"),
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
  const values = Object.fromEntries(single);
  // Links from before the "posted" filter used "old=yes".
  if (values.old === "yes") values.posted ??= "any";
  return filterSchema.parse(values);
}

const defaults = { show: "software", page: 1, sort: "newest" } as const;

// Makes the page address for these filters, for example "/jobs?city=Berlin".
export function jobsUrl(filters: Partial<JobFilters>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const isDefault = defaults[key as keyof typeof defaults] === value;
    if (value && !isDefault) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `/jobs?${query}` : "/jobs";
}

// The filters you have set. The search words, the order and the page number are
// not filters.
export function activeFilters({ q: _q, page: _page, sort: _sort, ...rest }: JobFilters) {
  return (Object.keys(rest) as (keyof typeof rest)[]).filter(
    (key) => rest[key] && !(key === "show" && rest.show === defaults.show),
  );
}
