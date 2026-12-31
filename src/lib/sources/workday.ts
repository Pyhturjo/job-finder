import { z } from "zod";
import { dateText, filledText, httpsLink } from "./fields";
import type { Http } from "./http";
import type { JobFeed } from "./read-items";
import { loadStudentJobs } from "./student-search";
import type { RawJob } from "./types";

const PAGE_SIZE = 20; // Workday gives 20 at most
const MAX_PAGES = 5;

const listSchema = z.object({
  total: z.number().int().nonnegative(),
  // Some entries have no title or address. They are not real jobs.
  jobPostings: z.array(
    z.object({ title: z.string().nullish(), externalPath: z.string().nullish() }),
  ),
});

const jobSchema = z.object({
  jobPostingInfo: z.object({
    id: filledText,
    title: filledText,
    jobDescription: filledText,
    location: z.string().nullish(),
    additionalLocations: z.array(z.string()).nullish(),
    country: z.object({ descriptor: z.string().nullish() }).nullish(),
    startDate: dateText.nullish().catch(null), // the day the job was posted
    timeType: z.string().nullish(),
    externalUrl: httpsLink,
  }),
});

export function readWorkdayJob(json: unknown, company: string): RawJob {
  const { jobPostingInfo: job } = jobSchema.parse(json);
  const country = job.country?.descriptor;
  const hasOnePlace = !job.additionalLocations?.length;

  return {
    source: "workday",
    externalId: job.id,
    title: job.title,
    company,
    location: [job.location, ...(job.additionalLocations ?? [])].filter(Boolean).join(" | ") || null,
    // The country is about the first place only, so other places need a look.
    isInGermany:
      country && /^(?:germany|deutschland)$/i.test(country)
        ? true
        : country && hasOnePlace
          ? false
          : null,
    isRemote: null,
    url: job.externalUrl,
    descriptionHtml: job.jobDescription,
    employmentType: job.timeType ?? null,
    tags: [],
    minHours: null,
    maxHours: null,
    postedAt: job.startDate ?? null,
  };
}

// The slug has three parts: "zeissgroup.wd3/External" is the company, the
// Workday data center and the name of the careers page.
export function loadWorkday(slug: string, company: string, http: Http): Promise<JobFeed> {
  const [host, site] = slug.split("/");
  const api = `https://${host}.myworkdayjobs.com/wday/cxs/${host.split(".")[0]}/${site}`;
  return loadStudentJobs(
    async (words, page) => {
      const list = listSchema.parse(
        await http.getJson(`${api}/jobs`, {
          body: {
            appliedFacets: {}, limit: PAGE_SIZE, offset: page * PAGE_SIZE, searchText: words,
          },
        }),
      );
      return {
        items: list.jobPostings.flatMap(({ title, externalPath }) =>
          title && externalPath?.startsWith("/job/") ? [{ id: externalPath, title }] : [],
        ),
        isLast: list.jobPostings.length < PAGE_SIZE,
      };
    },
    async ({ id }) =>
      readWorkdayJob(
        await http.getJson(new URL(`${api}${id}`).href, {
          headers: { Accept: "application/json" },
        }),
        company,
      ),
    MAX_PAGES,
  );
}
