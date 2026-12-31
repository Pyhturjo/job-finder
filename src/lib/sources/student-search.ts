import { readJobKind } from "@/lib/parse/job-kind";
import { isSoftwareJob } from "@/lib/parse/software";
import { HttpError } from "./http";
import type { JobFeed } from "./read-items";
import type { RawJob } from "./types";

export const studentSearches = ["Werkstudent", "Working Student"];

export function isStudentSoftware(title: string): boolean {
  return readJobKind(title) === "student" && isSoftwareJob(title);
}

// Very big companies have thousands of jobs, and the text of each job needs its
// own request. So we search for student jobs and load only the software ones.
export async function loadStudentJobs<T extends { title: string; id: string }>(
  listPage: (words: string, page: number) => Promise<{ items: T[]; isLast: boolean }>,
  loadJob: (item: T) => Promise<RawJob>,
  maxPages: number,
): Promise<JobFeed> {
  const found = new Map<string, T>();
  for (const words of studentSearches) {
    for (let page = 0; page < maxPages; page += 1) {
      const { items, isLast } = await listPage(words, page);
      const matches = items.filter((item) => isStudentSoftware(item.title));
      for (const item of matches) found.set(item.id, item);
      // The best matches come first. A page without any student job is the end.
      const hasStudentJob = items.some((item) => readJobKind(item.title) === "student");
      if (isLast || !hasStudentJob) break;
    }
  }

  const feed: JobFeed = { jobs: [], broken: 0 };
  for (const item of found.values()) {
    try {
      feed.jobs.push(await loadJob(item));
    } catch (error) {
      // A job that was just taken offline, or has no text, stops nothing.
      const isOneBadJob =
        (error instanceof HttpError && error.status === 404) ||
        (error instanceof Error && error.name === "ZodError");
      if (!isOneBadJob) throw error;
      feed.broken += 1;
    }
  }
  return feed;
}
