import { z } from "zod";
import { decodeCharacters } from "@/lib/parse/html";
import { dateText, filledOnly, filledText, httpsLink, joinText } from "./fields";
import type { Http } from "./http";
import { type JobFeed, readItems } from "./read-items";

const jobSchema = z.object({
  id: z.number(),
  title: filledText,
  content: z.string(),
  absolute_url: httpsLink,
  location: z.object({ name: z.string().nullish() }).nullish(),
  first_published: dateText.nullish(),
  departments: z.array(z.object({ name: z.string() })).nullish(),
  // Every company makes its own extra fields, such as "Employment Type".
  metadata: z.array(z.object({ name: z.string(), value: z.unknown() })).nullish(),
});

const feedSchema = z.object({ jobs: z.array(z.unknown()) });

export function readGreenhouse(json: unknown, company: string): JobFeed {
  return readItems(feedSchema.parse(json).jobs, jobSchema, (job) => {
    const typeFields = (job.metadata ?? [])
      .filter((field) => /employment|contract|time type/i.test(field.name))
      .map((field) => (typeof field.value === "string" ? field.value : null));

    return {
      source: "greenhouse",
      externalId: String(job.id),
      title: job.title,
      company,
      location: job.location?.name?.trim() || null,
      isInGermany: null,
      workplace: null,
      url: job.absolute_url,
      // Greenhouse sends its HTML as text: "&lt;p&gt;" and not "<p>".
      descriptionHtml: decodeCharacters(job.content),
      employmentType: joinText(...typeFields),
      tags: filledOnly(...(job.departments ?? []).map((department) => department.name)),
      minHours: null,
      maxHours: null,
      postedAt: job.first_published ?? null,
    };
  });
}

export async function loadGreenhouse(slug: string, company: string, http: Http): Promise<JobFeed> {
  const url = `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`;
  return readGreenhouse(await http.getJson(url), company);
}
