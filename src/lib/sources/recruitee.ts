import { z } from "zod";
import { dateText, filledOnly, filledText, httpsLink } from "./fields";
import type { Http } from "./http";
import { type JobFeed, readItems } from "./read-items";

// Companies that leave the hours empty send null or 0.
const hours = z
  .number()
  .nullish()
  .transform((value) => (value ? Math.round(value) : null));

const offerSchema = z.object({
  id: z.number(),
  title: filledText,
  description: z.string().nullish(),
  requirements: z.string().nullish(),
  careers_url: httpsLink,
  location: z.string().nullish(),
  locations: z
    .array(z.object({ name: z.string().nullish(), country_code: z.string().nullish() }))
    .optional()
    .catch(undefined),
  country_code: z.string().nullish(),
  remote: z.boolean().nullish(),
  on_site: z.boolean().nullish(),
  hybrid: z.boolean().nullish(),
  min_hours: hours,
  max_hours: hours,
  employment_type_code: z.string().nullish(),
  department: z.string().nullish(),
  published_at: dateText.nullish(),
});

const feedSchema = z.object({ offers: z.array(z.unknown()) });

export function readRecruitee(json: unknown, company: string): JobFeed {
  return readItems(feedSchema.parse(json).offers, offerSchema, (offer) => {
    const places = offer.locations ?? [];
    const countries = filledOnly(
      offer.country_code,
      ...places.map((place) => place.country_code),
    );
    // A job in several cities: the one in Germany is the one we want to show.
    const german = places.filter((place) => place.country_code === "DE");
    const location = filledOnly(...german.map((place) => place.name)).join(" | ");

    return {
      source: "recruitee",
      externalId: String(offer.id),
      title: offer.title,
      company,
      location: location || offer.location || null,
      isInGermany: countries.length > 0 ? countries.includes("DE") : null,
      workplace: offer.remote ? "remote" : offer.hybrid ? "hybrid" : offer.on_site ? "onsite" : null,
      url: offer.careers_url,
      descriptionHtml: `${offer.description ?? ""}${offer.requirements ?? ""}`,
      employmentType: offer.employment_type_code ?? null,
      tags: filledOnly(offer.department),
      minHours: offer.min_hours,
      maxHours: offer.max_hours,
      postedAt: offer.published_at ?? null,
    };
  });
}

export async function loadRecruitee(slug: string, company: string, http: Http): Promise<JobFeed> {
  return readRecruitee(await http.getJson(`https://${slug}.recruitee.com/api/offers/`), company);
}
