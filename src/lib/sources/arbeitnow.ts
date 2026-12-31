import { z } from "zod";
import { repairHtml } from "@/lib/parse/html";
import type { RawJob } from "./types";

const jobSchema = z.object({
  slug: z.string().min(1),
  company_name: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  remote: z.boolean(),
  url: z.url({ protocol: /^https$/ }),
  tags: z.array(z.string()),
  job_types: z.array(z.string()),
  location: z.string(),
  created_at: z.number().int().positive(), // seconds since 1970
});

const pageSchema = z.object({
  data: z.array(z.unknown()),
  links: z.object({ next: z.string().nullable() }),
});

export type JobPage = {
  jobs: RawJob[];
  broken: number; // jobs that did not have the expected fields
  hasNext: boolean;
};

export function arbeitnowUrl(page: number): string {
  return `https://www.arbeitnow.com/api/job-board-api?page=${page}`;
}

export function readArbeitnowPage(json: unknown): JobPage {
  const page = pageSchema.parse(json);
  const jobs: RawJob[] = [];
  let broken = 0;

  for (const item of page.data) {
    const result = jobSchema.safeParse(item);
    if (!result.success) {
      broken += 1;
      continue;
    }
    const job = result.data;
    jobs.push({
      source: "arbeitnow",
      externalId: job.slug,
      title: job.title.trim(),
      company: job.company_name.trim(),
      location: job.location.trim() || null,
      // Arbeitnow says "false" for almost every job, also for posts that offer
      // remote work. So "false" only means that we don't know.
      isRemote: job.remote ? true : null,
      url: job.url,
      descriptionHtml: repairHtml(job.description),
      employmentType: job.job_types.join(", ") || null,
      tags: job.tags,
      minHours: null,
      maxHours: null,
      postedAt: new Date(job.created_at * 1000),
    });
  }

  return { jobs, broken, hasNext: page.links.next !== null };
}
