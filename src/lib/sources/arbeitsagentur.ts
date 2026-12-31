import { z } from "zod";
import { dateText, filledText } from "./fields";
import { textToHtml } from "./plain-text";
import type { RawJob } from "./types";

// The job board of the German state job agency (Bundesagentur für Arbeit).
// This is the address its own website uses. It is not an official offer for
// other apps, so it can change without a warning.
const api = "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc";

// Everybody uses this same public key. It is part of the agency's website.
export const agencyHeaders = { "X-API-Key": "jobboerse-jobsuche" };
export const agencySearches = ["Werkstudent", "Working Student"];
export const AGENCY_PAGE_SIZE = 100;

export function agencySearchUrl(words: string, page: number): string {
  const query = new URLSearchParams({
    was: words, page: String(page), size: String(AGENCY_PAGE_SIZE),
  });
  return `${api}/v6/jobs?${query}`;
}

export function agencyJobUrl(id: string): string {
  return `${api}/v4/jobdetails/${encodeURIComponent(Buffer.from(id).toString("base64"))}`;
}

const itemSchema = z.object({
  referenznummer: filledText,
  stellenangebotsTitel: filledText,
  firma: z.string().nullish(),
  datumErsteVeroeffentlichung: dateText.nullish().catch(null),
  // German time without a time zone. Reading it as UTC gives a time that is a
  // little too late, so we never miss a change.
  aenderungsdatum: z
    .string()
    .transform((text) => new Date(/Z$|[+-]\d\d:\d\d$/.test(text) ? text : `${text}Z`))
    .refine((date) => !Number.isNaN(date.getTime())),
  stellenlokationen: z
    .array(
      z.object({
        adresse: z.object({ ort: z.string().nullish(), land: z.string().nullish() }).nullish(),
      }),
    )
    .nullish(),
});
export type AgencyItem = z.infer<typeof itemSchema>;

const searchSchema = z.object({
  // This field is missing when nothing was found.
  ergebnisliste: z.array(z.unknown()).default([]),
  maxErgebnisse: z.number().int().nonnegative(),
});

export function readAgencySearch(json: unknown) {
  const page = searchSchema.parse(json);
  const items = page.ergebnisliste.flatMap((item) => {
    const result = itemSchema.safeParse(item);
    return result.success ? [result.data] : [];
  });
  return {
    items,
    broken: page.ergebnisliste.length - items.length,
    size: page.ergebnisliste.length,
    total: page.maxErgebnisse,
  };
}

const detailsSchema = z.object({ stellenangebotsBeschreibung: filledText });

// The list has no job text, so every job also needs its own page.
export function readAgencyJob(item: AgencyItem, json: unknown): RawJob {
  const { stellenangebotsBeschreibung: text } = detailsSchema.parse(json);
  const places = (item.stellenlokationen ?? []).flatMap(({ adresse }) => adresse ?? []);
  const cities = [...new Set(places.flatMap(({ ort }) => ort?.trim() || []))];
  const countries = places.flatMap(({ land }) => land ?? []);

  return {
    source: "arbeitsagentur",
    externalId: item.referenznummer,
    title: item.stellenangebotsTitel,
    company: item.firma?.trim() || "Company not stated",
    location: cities.slice(0, 5).join(" / ") || null,
    isInGermany: countries.length === 0 ? null : countries.includes("DEUTSCHLAND"),
    // The agency only says if home office is possible, not if the job is remote.
    isRemote: null,
    url: `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(item.referenznummer)}`,
    descriptionHtml: textToHtml(text),
    employmentType: null,
    tags: [],
    minHours: null,
    maxHours: null,
    postedAt: item.datumErsteVeroeffentlichung ?? null,
  };
}
