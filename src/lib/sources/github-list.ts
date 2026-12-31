import { z } from "zod";
import { dateText, filledText, httpsLink } from "./fields";
import { type JobFeed, readItems } from "./read-items";

// A public list of student tech jobs in Europe, made new every day:
// https://github.com/wiks-sq/europe-tech-internships-2027
// Its license (CC BY 4.0) lets us use it when we link to it.
export const githubListUrl =
  "https://raw.githubusercontent.com/wiks-sq/europe-tech-internships-2027/main/data/jobs.json";

const jobSchema = z.object({
  id: filledText,
  title: filledText,
  company: filledText,
  type: z.string().nullish(),
  city: z.string().nullish(),
  location: z.string().nullish(),
  country: z.string(),
  remote: z.boolean().nullish(),
  posted: dateText.nullish().catch(null),
  url: httpsLink,
});

const listSchema = z.object({ jobs: z.array(z.unknown()) });

export function readGithubList(json: unknown): JobFeed {
  return readItems(listSchema.parse(json).jobs, jobSchema, (job) => ({
    source: "githublist",
    externalId: job.id,
    title: job.title,
    company: job.company,
    location: job.location || job.city || null,
    isInGermany: job.country === "DE",
    // The list says only "remote" or nothing, so "nothing" is not stated.
    workplace: job.remote ? "remote" : null,
    url: job.url,
    descriptionHtml: "", // the list has no job text
    employmentType: job.type === "working-student" ? "working student" : (job.type ?? null),
    tags: [],
    minHours: null,
    maxHours: null,
    postedAt: job.posted ?? null,
  }));
}
