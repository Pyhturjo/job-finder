import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import { jobs } from "@/db/schema";
import type { PastedJob } from "@/lib/forms";
import { linkDuplicates } from "./link-duplicates";
import { saveJobs } from "./save-jobs";

function textToHtml(text: string): string {
  const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return safe
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export async function addPastedJob(
  db: Database,
  input: PastedJob,
): Promise<{ id: number; isNew: boolean }> {
  // The same link, or the same title and text, always gives the same number.
  // That is how we notice a job that you pasted before.
  const externalId = createHash("sha256")
    .update(input.url ?? JSON.stringify([input.title, input.description]))
    .digest("hex");

  const saved = await saveJobs(db, "manual", [
    {
      source: "manual",
      externalId,
      title: input.title,
      company: input.company,
      location: input.location,
      isInGermany: null,
      workplace: null,
      url: input.url,
      descriptionHtml: textToHtml(input.description),
      employmentType: null,
      tags: [],
      minHours: null,
      maxHours: null,
      postedAt: null,
    },
  ]);
  await linkDuplicates(db);

  const [job] = await db
    .select({ id: jobs.id, mainJobId: jobs.mainJobId })
    .from(jobs)
    .where(
      and(
        eq(jobs.source, "manual"),
        eq(jobs.companyName, input.company),
        eq(jobs.externalId, externalId),
      ),
    );
  // When a company page already has this job, open that one.
  return { id: job.mainJobId ?? job.id, isNew: saved.new === 1 && job.mainJobId === null };
}
