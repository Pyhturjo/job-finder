import { z } from "zod";
import type { GermanResult } from "@/lib/parse/german-level";
import { dateText, filledText, httpsLink, readWorkplaceField } from "./fields";
import { textToHtml } from "./plain-text";
import { type JobFeed, readItems } from "./read-items";

// workingstudentjobs.de offers its list to other apps for free, without a key:
// https://www.workingstudentjobs.de/developers
// Its rules: link every job with the address it sends, and don't build a second
// job website from it. "ref" tells them which app is asking.
const api = "https://www.workingstudentjobs.de/api/v1/jobs";
const PAGE_SIZE = 300;

export function studentJobsUrl(cursor: string | null): string {
  const query = new URLSearchParams({
    limit: String(PAGE_SIZE), field: "tech", type: "working_student", ref: "job-finder",
  });
  if (cursor) query.set("cursor", cursor);
  return `${api}?${query}`;
}

const amount = z.number().nonnegative().nullish().catch(null);

const jobSchema = z.object({
  id: filledText,
  title: filledText,
  apply_url: httpsLink, // leads to the original post
  company: z.object({ name: z.string().nullish() }).nullish(),
  location: z.object({ city: z.string().nullish() }).nullish(),
  working_mode: z.string().nullish(),
  skills: z.array(z.string()).catch([]),
  languages: z.object({ german: z.string() }),
  posted_at: dateText,
  details: z
    .object({
      study_fields: z.array(z.string()).catch([]),
      enrolment: z.string().nullish(),
      german_level: z
        .object({ level: z.string().nullish(), cefr: z.string().nullish() })
        .nullish(),
      hours_per_week: z.object({ min: amount, max: amount }).nullish(),
      duration_months: z.object({ min: amount, max: amount }).nullish(),
      start: z.object({ asap: z.boolean().nullish(), date: z.string().nullish() }).nullish(),
    })
    .nullish(),
});
type Item = z.infer<typeof jobSchema>;

const pageSchema = z.object({
  data: z.array(z.unknown()),
  links: z.object({ next: z.string().nullish() }),
});

const levels = { basic: "A2", good: "B2", fluent: "C1", native: "C2" } as const;
const exactLevels = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);

function readGerman({ languages, details }: Item): GermanResult {
  if (languages.german === "optional" || languages.german === "not_required") {
    return { level: "none", source: "stated" };
  }
  const exact = exactLevels.safeParse(details?.german_level?.cefr);
  if (exact.success) return { level: exact.data, source: "stated" };
  const word = details?.german_level?.level;
  if (word && word in levels) {
    return { level: levels[word as keyof typeof levels], source: "stated" };
  }
  // German is needed, but the post does not say how much.
  return { level: "B2", source: "guessed" };
}

// The source sends facts and no text, so we write the facts as a short list.
function describe({ skills, details }: Item): string {
  const start = details?.start?.asap ? "as soon as possible" : details?.start?.date;
  const { min, max } = details?.duration_months ?? {};
  const months = min && max && min !== max ? `${min} to ${max}` : (min ?? max);
  const facts: [string, string | null | undefined][] = [
    ["Skills", skills.join(", ")],
    ["Field of study", details?.study_fields.join(", ").replaceAll("_", " ")],
    ["Start", start],
    ["Duration", months ? `${months} months` : null],
  ];
  return facts
    .filter(([, value]) => value)
    .map(([name, value]) => `- ${name}: ${value}`)
    .join("\n");
}

// A thesis at a company is not a working student job, unless the title says so.
const isThesis = /thesis|abschlussarbeit|(?:bachelor|master)(?:arbeit|and)/i;

export function readStudentJobsPage(json: unknown): JobFeed & { next: string | null } {
  const { data, links } = pageSchema.parse(json);
  const feed = readItems(data, jobSchema, (job) => {
    // They also write "onsite" when the post says nothing, so we don't trust it.
    const workplace = readWorkplaceField(job.working_mode);
    const hours = job.details?.hours_per_week;
    return {
      source: "workingstudentjobs",
      externalId: job.id,
      title: job.title,
      company: job.company?.name?.trim() || "Company not stated",
      location: job.location?.city?.trim() || null,
      isInGermany: true, // the website lists jobs in Germany only
      workplace: workplace === "onsite" ? null : workplace,
      url: job.apply_url,
      descriptionHtml: textToHtml(describe(job)),
      employmentType: isThesis.test(job.title) ? null : "working student",
      tags: [],
      minHours: hours?.min ? Math.floor(hours.min) : null,
      maxHours: hours?.max ? Math.ceil(hours.max) : null,
      postedAt: job.posted_at,
      known: {
        german: readGerman(job),
        needsEnrolment: job.details?.enrolment ? job.details.enrolment === "required" : null,
      },
    };
  });
  // We take only the cursor and build the address ourselves.
  const next = links.next && URL.canParse(links.next) ? new URL(links.next) : null;
  return { ...feed, next: next?.searchParams.get("cursor") ?? null };
}
