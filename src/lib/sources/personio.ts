import { XMLParser } from "fast-xml-parser";
import { z } from "zod";
import { dateText, filledOnly, filledText, httpsLink, joinText } from "./fields";
import { firstThatExists, type Http } from "./http";
import { type JobFeed, readItems } from "./read-items";
import type { RawJob } from "./types";

const listTags = new Set([
  "workzag-jobs.position",
  "workzag-jobs.position.additionalOffices.office",
  "workzag-jobs.position.jobDescriptions.jobDescription",
]);

const parser = new XMLParser({
  parseTagValue: false, // keep "007" as text
  // A list with one entry must still be a list.
  isArray: (_name, path) => listTags.has(String(path)),
});

const optionalText = z.string().optional();

const positionSchema = z.object({
  id: filledText,
  name: filledText,
  office: optionalText,
  additionalOffices: z
    .object({ office: z.array(z.string()) })
    .optional()
    .catch(undefined),
  department: optionalText,
  employmentType: optionalText,
  schedule: optionalText,
  createdAt: dateText.optional(),
  applyUrl: httpsLink.optional().catch(undefined),
  jobDescriptionCombined: optionalText,
  jobDescriptions: z
    .object({
      jobDescription: z.array(z.object({ name: z.string(), value: z.string() })),
    })
    .optional()
    .catch(undefined),
});

type Position = z.infer<typeof positionSchema>;

function descriptionOf(position: Position): string {
  if (position.jobDescriptionCombined) return position.jobDescriptionCombined;
  const parts = position.jobDescriptions?.jobDescription ?? [];
  return parts.map(({ name, value }) => `<h2>${name}</h2>${value}`).join("");
}

export function readPersonioXml(xml: string, company: string, pageUrl: string): JobFeed {
  const root = parser.parse(xml)?.["workzag-jobs"];
  if (root === undefined) {
    throw new Error("Personio did not send a job list for this company.");
  }

  return readItems(root.position ?? [], positionSchema, (position) => ({
    source: "personio",
    externalId: position.id,
    title: position.name,
    company,
    location:
      filledOnly(position.office, ...(position.additionalOffices?.office ?? [])).join(" | ") ||
      null,
    isInGermany: null,
    workplace: null,
    url: position.applyUrl ?? new URL(`/job/${position.id}`, pageUrl).href,
    descriptionHtml: descriptionOf(position),
    employmentType: joinText(position.employmentType, position.schedule),
    tags: filledOnly(position.department),
    minHours: null,
    maxHours: null,
    postedAt: position.createdAt ?? null,
  }));
}

// Personio sends the text only in the languages that the company filled in. So
// we ask for English and German, and keep the version that has a text.
export function mergeLanguages(english: JobFeed, german: JobFeed): JobFeed {
  const jobs = new Map<string, RawJob>();
  for (const job of [...german.jobs, ...english.jobs]) {
    if (job.descriptionHtml || !jobs.has(job.externalId)) jobs.set(job.externalId, job);
  }
  return { jobs: [...jobs.values()], broken: Math.max(english.broken, german.broken) };
}

export async function loadPersonio(slug: string, company: string, http: Http): Promise<JobFeed> {
  const hosts = [`https://${slug}.jobs.personio.de`, `https://${slug}.jobs.personio.com`];
  const load = (host: string, language: string) =>
    http
      .getText(`${host}/xml?language=${language}`)
      .then((xml) => readPersonioXml(xml, company, host));

  const { host, english } = await firstThatExists(hosts, async (host) => ({
    host,
    english: await load(host, "en"),
  }));
  return mergeLanguages(english, await load(host, "de"));
}
