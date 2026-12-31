import type { applicationStatuses, jobSources } from "@/db/schema";
import type { GermanResult } from "./parse/german-level";
import type { RawJob } from "./sources/types";

export type JobStatus = (typeof applicationStatuses)[number];
export type JobSource = (typeof jobSources)[number];

export const statusLabels: Record<JobStatus, string> = {
  new: "New",
  saved: "Saved",
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export const sourceLabels: Record<JobSource, string> = {
  arbeitnow: "Arbeitnow",
  arbeitsagentur: "Arbeitsagentur",
  workingstudentjobs: "workingstudentjobs.de",
  githublist: "GitHub job list",
  personio: "Personio",
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  recruitee: "Recruitee",
  smartrecruiters: "SmartRecruiters",
  manual: "Added by me",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Berlin",
});
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Berlin",
});

export function formatDate(date: Date | null): string {
  return date ? dateFormat.format(date) : "not stated";
}

export function formatTime(date: Date): string {
  return timeFormat.format(date);
}

export function formatHours(min: number | null, max: number | null): string {
  if (min === null && max === null) return "not stated";
  if (min === null) return `up to ${max} h/week`;
  if (max === null) return `from ${min} h/week`;
  return min === max ? `${min} h/week` : `${min}–${max} h/week`;
}

export function formatGerman({ level, source }: GermanResult): string {
  if (level === null) return "not stated";
  if (level === "none") return "not required";
  return source === "guessed" ? `${level} (guessed)` : level;
}

// Its license asks for this link. See lib/sources/github-list.ts.
export const githubListPage = "https://github.com/wiks-sq/europe-tech-internships-2027";

export const workplaceLabels = { remote: "Remote", hybrid: "Hybrid", onsite: "On-site" };

export function formatWorkplace(workplace: RawJob["workplace"]): string {
  return workplace ? workplaceLabels[workplace] : "not stated";
}
