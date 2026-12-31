import { z } from "zod";
import { dateText, filledText, httpsLink, joinText } from "./fields";
import { textToHtml } from "./plain-text";
import { type JobFeed, readItems } from "./read-items";

export type AdzunaKey = { id: string; key: string };

export const adzunaSearches = ["werkstudent", "working student"];
export const ADZUNA_PAGE_SIZE = 50;

// The key comes from .env.local. Without it, this source is skipped.
export function readAdzunaKey(env: Record<string, string | undefined>): AdzunaKey | null {
  const id = env.ADZUNA_APP_ID?.trim();
  const key = env.ADZUNA_APP_KEY?.trim();
  return id && key ? { id, key } : null;
}

export function adzunaUrl({ id, key }: AdzunaKey, words: string, page: number): string {
  const query = new URLSearchParams({
    app_id: id,
    app_key: key,
    title_only: words,
    category: "it-jobs",
    results_per_page: String(ADZUNA_PAGE_SIZE),
    max_days_old: "60",
    sort_by: "date",
  });
  return `https://api.adzuna.com/v1/api/jobs/de/search/${page}?${query}`;
}

const jobSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String).pipe(filledText),
  title: filledText,
  description: z.string(), // only the first lines of the post
  redirect_url: httpsLink,
  created: dateText,
  company: z.object({ display_name: z.string().nullish() }).nullish(),
  location: z.object({ display_name: z.string().nullish() }).nullish(),
  contract_type: z.string().nullish(),
  contract_time: z.string().nullish(),
});

const pageSchema = z.object({ results: z.array(z.unknown()) });

// Adzuna can mark the words we searched for: "<strong>Werkstudent</strong>".
const withoutTags = (text: string) => text.replace(/<\/?\w+>/g, "").trim();

export function readAdzunaPage(json: unknown): JobFeed & { size: number } {
  const { results } = pageSchema.parse(json);
  const feed = readItems(results, jobSchema, (job) => ({
    source: "adzuna",
    externalId: job.id,
    title: withoutTags(job.title),
    company: job.company?.display_name?.trim() || "Company not stated",
    location: job.location?.display_name?.trim() || null,
    isInGermany: true, // we search only the German part of Adzuna
    isRemote: null,
    url: job.redirect_url,
    descriptionHtml: textToHtml(withoutTags(job.description)),
    employmentType: joinText(job.contract_type, job.contract_time),
    tags: [],
    minHours: null,
    maxHours: null,
    postedAt: job.created,
  }));
  return { ...feed, size: results.length };
}
