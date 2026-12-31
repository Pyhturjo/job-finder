import { z } from "zod";
import { readIsInGermany } from "@/lib/parse/place";
import { dateText, filledOnly, filledText, httpsLink, readWorkplaceField } from "./fields";
import type { Http } from "./http";
import { type JobFeed, readItems } from "./read-items";

const addressSchema = z
  .object({ postalAddress: z.object({ addressCountry: z.string().nullish() }).nullish() })
  .nullish();

const jobSchema = z.object({
  id: filledText,
  title: filledText,
  descriptionHtml: z.string(),
  jobUrl: httpsLink,
  isListed: z.boolean(),
  isRemote: z.boolean().nullish(),
  workplaceType: z.string().nullish(),
  employmentType: z.string().nullish(),
  department: z.string().nullish(),
  team: z.string().nullish(),
  location: z.string().nullish(),
  secondaryLocations: z
    .array(z.object({ location: z.string().nullish(), address: addressSchema }))
    .nullish(),
  address: addressSchema,
  publishedAt: dateText.nullish(),
});

const feedSchema = z.object({ jobs: z.array(z.unknown()) });

export function readAshby(json: unknown, company: string): JobFeed {
  return readItems(feedSchema.parse(json).jobs, jobSchema, (job) => {
    if (!job.isListed) return null;

    const others = job.secondaryLocations ?? [];
    const countries = filledOnly(
      ...[job, ...others].map((place) => place.address?.postalAddress?.addressCountry),
    );
    const isGermany = (country: string) => country === "DE" || readIsInGermany(country) === true;

    return {
      source: "ashby",
      externalId: job.id,
      title: job.title,
      company,
      location:
        filledOnly(job.location, ...others.map((place) => place.location)).join(" | ") || null,
      // Without a country for every place, the place names decide.
      isInGermany: countries.some(isGermany)
        ? true
        : countries.length === others.length + 1
          ? false
          : null,
      // Ashby also says "isRemote" for hybrid jobs, so the workplace type wins.
      workplace: readWorkplaceField(job.workplaceType) ?? (job.isRemote ? "remote" : null),
      url: job.jobUrl,
      descriptionHtml: job.descriptionHtml,
      employmentType: job.employmentType ?? null,
      tags: filledOnly(job.department, job.team),
      minHours: null,
      maxHours: null,
      postedAt: job.publishedAt ?? null,
    };
  });
}

export async function loadAshby(slug: string, company: string, http: Http): Promise<JobFeed> {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`;
  return readAshby(await http.getJson(url), company);
}
