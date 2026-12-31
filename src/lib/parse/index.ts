import type { RawJob } from "@/lib/sources/types";
import { readDeadline } from "./deadline";
import { readGermanLevel } from "./german-level";
import { readWeeklyHours } from "./hours";
import { readJobKind } from "./job-kind";
import { readLanguage } from "./language";
import { readCity, readWorkplace } from "./place";
import { readSkills } from "./skills";
import { isSoftwareJob } from "./software";
import { readMinSemestersLeft, readNeedsEnrolment } from "./student-rules";

type ParseInput = Pick<
  RawJob,
  "title" | "location" | "workplace" | "employmentType" | "tags" | "minHours" | "maxHours" | "known"
> & {
  text: string; // the description without HTML
};

// Reads every fact we can find in a post. null always means "not stated".
export function parseJob(job: ParseInput) {
  const { title, text, location } = job;
  const language = readLanguage(text);
  const german = job.known?.german ?? readGermanLevel(`${title}\n${text}`, language);
  // Hours from the source itself are safer than hours found in the text.
  const sourceHasHours = job.minHours !== null || job.maxHours !== null;
  const hours = sourceHasHours
    ? { min: job.minHours, max: job.maxHours }
    : readWeeklyHours(`${title}\n${text}`);

  return {
    language,
    jobKind: readJobKind(title, job.employmentType),
    isSoftware: isSoftwareJob(title, job.tags),
    city: readCity(location),
    workplace: job.workplace ?? readWorkplace(title, location, text),
    minHours: hours.min,
    maxHours: hours.max,
    germanLevel: german.level,
    germanSource: german.source,
    needsEnrolment: job.known ? job.known.needsEnrolment : readNeedsEnrolment(text),
    minSemestersLeft: readMinSemestersLeft(text),
    skills: readSkills(`${title}\n${text}`),
    deadlineAt: readDeadline(text),
  };
}
