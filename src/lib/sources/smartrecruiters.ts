import { z } from "zod";
import { dateText, filledText, httpsLink } from "./fields";
import type { Http } from "./http";
import type { JobFeed } from "./read-items";
import { loadStudentJobs } from "./student-search";
import type { RawJob } from "./types";

const PAGE_SIZE = 100;
const MAX_PAGES = 3;

const listSchema = z.object({
  totalFound: z.number().int().nonnegative(),
  content: z.array(z.object({ id: filledText, name: filledText })),
});

const section = z.object({ title: z.string().nullish(), text: z.string().nullish() }).nullish();
const jobSchema = z.object({
  id: filledText,
  name: filledText,
  postingUrl: httpsLink,
  releasedDate: dateText.nullish().catch(null),
  location: z.object({
    city: z.string().nullish(),
    country: z.string().nullish(),
    remote: z.boolean().nullish(),
    hybrid: z.boolean().nullish(),
  }),
  typeOfEmployment: z.object({ label: z.string().nullish() }).nullish(),
  jobAd: z.object({
    sections: z.object({
      companyDescription: section,
      jobDescription: section,
      qualifications: section,
      additionalInformation: section,
    }),
  }),
});

export function readSmartRecruitersJob(json: unknown, company: string): RawJob {
  const job = jobSchema.parse(json);
  const { companyDescription, jobDescription, qualifications, additionalInformation } =
    job.jobAd.sections;
  const parts = [companyDescription, jobDescription, qualifications, additionalInformation];

  return {
    source: "smartrecruiters",
    externalId: job.id,
    title: job.name,
    company,
    location: job.location.city ?? null,
    isInGermany: job.location.country ? job.location.country.toLowerCase() === "de" : null,
    // "false" can also mean that nobody filled in this field.
    workplace: job.location.hybrid ? "hybrid" : job.location.remote ? "remote" : null,
    url: job.postingUrl,
    descriptionHtml: parts
      .map((part) => part?.text && `<h3>${part.title ?? ""}</h3>${part.text}`)
      .filter(Boolean)
      .join(""),
    employmentType: job.typeOfEmployment?.label ?? null,
    tags: [],
    minHours: null,
    maxHours: null,
    postedAt: job.releasedDate ?? null,
  };
}

export function loadSmartRecruiters(slug: string, company: string, http: Http): Promise<JobFeed> {
  const postings = `https://api.smartrecruiters.com/v1/companies/${slug}/postings`;
  return loadStudentJobs(
    async (words, page) => {
      const query = new URLSearchParams({
        country: "de", q: words, limit: String(PAGE_SIZE), offset: String(page * PAGE_SIZE),
      });
      const list = listSchema.parse(await http.getJson(`${postings}?${query}`));
      return {
        items: list.content.map(({ id, name }) => ({ id, title: name })),
        isLast: (page + 1) * PAGE_SIZE >= list.totalFound,
      };
    },
    async ({ id }) =>
      readSmartRecruitersJob(
        await http.getJson(`${postings}/${encodeURIComponent(id)}`),
        company,
      ),
    MAX_PAGES,
  );
}
