import type { jobSources, workplaces } from "@/db/schema";
import type { GermanResult } from "@/lib/parse/german-level";

// Every job source returns its jobs in this shape.
export type RawJob = {
  source: (typeof jobSources)[number];
  externalId: string; // unique within source + company
  title: string;
  company: string;
  location: string | null;
  isInGermany: boolean | null; // null = the source does not say the country
  workplace: (typeof workplaces)[number] | null; // null = not stated
  url: string | null; // null only for pasted jobs
  descriptionHtml: string;
  employmentType: string | null;
  tags: string[]; // extra words from the source, such as "Software Development"
  minHours: number | null;
  maxHours: number | null;
  postedAt: Date | null;
  // Some sources send facts and no text. These count instead of our own reading.
  known?: { german: GermanResult; needsEnrolment: boolean | null };
};
