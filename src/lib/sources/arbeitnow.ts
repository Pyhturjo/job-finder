import { z } from "zod";
import { repairHtml } from "@/lib/parse/html";
import { filledText, httpsLink } from "./fields";
import { type JobFeed, readItems } from "./read-items";

const jobSchema = z.object({
  slug: filledText,
  company_name: filledText,
  title: filledText,
  description: z.string(),
  remote: z.boolean(),
  url: httpsLink,
  tags: z.array(z.string()),
  job_types: z.array(z.string()),
  location: z.string(),
  created_at: z.number().int().positive(), // seconds since 1970
});

const pageSchema = z.object({
  data: z.array(z.unknown()),
  links: z.object({ next: z.string().nullable() }),
});

export function arbeitnowUrl(page: number): string {
  return `https://www.arbeitnow.com/api/job-board-api?page=${page}`;
}

export function readArbeitnowPage(json: unknown): JobFeed & { hasNext: boolean } {
  const page = pageSchema.parse(json);
  const feed = readItems(page.data, jobSchema, (job) => ({
    source: "arbeitnow",
    externalId: job.slug,
    title: job.title,
    company: job.company_name,
    location: job.location.trim() || null,
    isInGermany: null,
    // Arbeitnow says "false" for almost every job, also for posts that offer
    // remote work. So "false" only means that we don't know.
    workplace: job.remote ? "remote" : null,
    url: job.url,
    descriptionHtml: repairHtml(job.description),
    employmentType: job.job_types.join(", ") || null,
    tags: job.tags,
    minHours: null,
    maxHours: null,
    postedAt: new Date(job.created_at * 1000),
  }));
  return { ...feed, hasNext: page.links.next !== null };
}
