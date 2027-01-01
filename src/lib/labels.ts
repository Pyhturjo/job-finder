import type { applicationStatuses, jobSources } from "@/db/schema";
import type { GermanResult } from "./parse/german-level";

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

export const showLabels = {
  software: "Student software jobs",
  student: "All student jobs",
  internship: "Internships",
  all: "All jobs",
  hidden: "Jobs I have hidden",
} as const;

export const languageLabels = { en: "English", de: "German", unknown: "Not known" } as const;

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

// The day of a date in Germany, as a number that grows by one every day.
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" });
const dayNumber = (date: Date) => Date.parse(dayFormat.format(date)) / (24 * 60 * 60 * 1000);

export function daysSince(date: Date, now = new Date()): number {
  return Math.max(0, dayNumber(now) - dayNumber(date));
}

// How old a post is, in words: "today", "3 days ago", "2 weeks ago".
export function formatAge(date: Date, now = new Date()): string {
  const days = daysSince(date, now);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 61) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 730) return `${Math.floor(days / 30.4)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

export const postedLabels = {
  1: "Last 24 hours",
  3: "Last 3 days",
  7: "Last 7 days",
  14: "Last 14 days",
  30: "Last 30 days",
  any: "Any time",
} as const;

export const sortLabels = {
  newest: "Newest first",
  match: "Best match first",
  oldest: "Oldest first",
  german: "Least German first",
  company: "Company A to Z",
} as const;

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

// The runs of the daily search, with the "Run workflow" button.
export const dailyRunsPage = "https://github.com/Pyhturjo/job-finder/actions/workflows/daily.yml";

export const workplaceLabels = { remote: "Remote", hybrid: "Hybrid", onsite: "On-site" };
