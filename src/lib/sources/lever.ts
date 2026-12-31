import { z } from "zod";
import { filledOnly, filledText, httpsLink, readWorkplaceField } from "./fields";
import { firstThatExists, type Http } from "./http";
import { type JobFeed, readItems } from "./read-items";

const postingSchema = z.object({
  id: filledText,
  text: filledText, // the job title
  description: z.string().nullish(),
  lists: z.array(z.object({ text: z.string(), content: z.string() })).nullish(),
  additional: z.string().nullish(),
  hostedUrl: httpsLink,
  createdAt: z.number().int().positive().nullish(), // milliseconds since 1970
  country: z.string().nullish(),
  workplaceType: z.string().nullish(),
  categories: z.object({
    commitment: z.string().nullish(),
    department: z.string().nullish(),
    team: z.string().nullish(),
    location: z.string().nullish(),
    allLocations: z.array(z.string()).nullish(),
  }),
});

export function readLever(json: unknown, company: string): JobFeed {
  return readItems(z.array(z.unknown()).parse(json), postingSchema, (posting) => {
    const { commitment, department, team, location, allLocations } = posting.categories;
    const lists = (posting.lists ?? []).map(
      ({ text, content }) => `<h3>${text}</h3><ul>${content}</ul>`,
    );
    const hasOnePlace = (allLocations ?? []).length <= 1;

    return {
      source: "lever",
      externalId: posting.id,
      title: posting.text,
      company,
      location: allLocations?.join(" | ") || location || null,
      // The country is about the first place only, so other places need a look.
      isInGermany:
        posting.country === "DE" ? true : posting.country && hasOnePlace ? false : null,
      workplace: readWorkplaceField(posting.workplaceType),
      url: posting.hostedUrl,
      descriptionHtml: [posting.description, ...lists, posting.additional].join(""),
      employmentType: commitment ?? null,
      tags: filledOnly(department, team),
      minHours: null,
      maxHours: null,
      postedAt: posting.createdAt ? new Date(posting.createdAt) : null,
    };
  });
}

export async function loadLever(slug: string, company: string, http: Http): Promise<JobFeed> {
  const urls = ["api.lever.co", "api.eu.lever.co"].map(
    (host) => `https://${host}/v0/postings/${slug}?mode=json`,
  );
  return readLever(await firstThatExists(urls, http.getJson), company);
}
