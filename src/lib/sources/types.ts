import type { jobSources } from "@/db/schema";

// Every job source returns its jobs in this shape.
export type RawJob = {
  source: (typeof jobSources)[number];
  externalId: string; // unique within source + company
  title: string;
  company: string;
  location: string | null;
  isInGermany: boolean | null; // null = the source does not say the country
  isRemote: boolean | null; // null = not stated
  url: string | null; // null only for pasted jobs
  descriptionHtml: string;
  employmentType: string | null;
  tags: string[]; // extra words from the source, such as "Software Development"
  minHours: number | null;
  maxHours: number | null;
  postedAt: Date | null;
};
