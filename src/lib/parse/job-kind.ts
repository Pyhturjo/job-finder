import type { jobKinds } from "@/db/schema";
import { wholeWord } from "./words";

export type JobKind = (typeof jobKinds)[number];

const studentJob =
  /werkstud(?:ent|ier|ium)|working\s+student|student\s+assistant|studentische[rn]?\s+(?:hilfskr[aä]ft|assisten|mitarbeit|aushilfe)/i;
const hiwi = wholeWord("hiwi");
const internship = /praktikum|praktika|internship/i;
const intern = wholeWord("interns?");
const studentType = /working[\s_-]*student|werkstud(?:ent|ier|ium)/i;
const internType = /praktik|(?<!\p{L})intern(?:ship)?s?(?!\p{L})/iu;
const fullTime = /vollzeit|full[\s_-]?time/i;

export function readJobKind(
  title: string,
  employmentType: string | null = null,
): JobKind {
  // Student words win: "Praktikum oder Werkstudent" is also a student job.
  if (studentJob.test(title) || hiwi.test(title)) return "student";
  if (internship.test(title) || intern.test(title)) return "internship";
  if (!employmentType) return "other";
  // Some sources have their own field for the job type, such as "Working Student".
  if (studentType.test(employmentType)) return "student";
  if (internType.test(employmentType)) return "internship";
  if (fullTime.test(employmentType)) return "full_time";
  return "other";
}
