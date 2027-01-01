"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import { documentLanguages } from "@/db/schema";
import { requireLogin } from "@/server/auth";
import { type SavedCv, saveCvVersion } from "@/server/documents";
import { getJob } from "@/server/jobs";
import { getProfile } from "@/server/profile";

const inputSchema = z.object({
  jobId: z.number().int().positive().max(2_147_483_647),
  language: z.enum(documentLanguages),
  choices: z.object({
    accepted: z.array(z.string().max(300)).max(500),
    hidden: z.array(z.string().max(10_000)).max(1000),
    texts: z.record(z.string().max(10_000), z.string().max(10_000)),
  }),
});

const failed = (message: string): SavedCv => ({ ok: false, problems: {}, message });

export async function saveCv(input: z.input<typeof inputSchema>): Promise<SavedCv> {
  await requireLogin();
  const checked = inputSchema.safeParse(input);
  if (!checked.success) return failed("This CV could not be read. Reload the page and try again.");
  const { jobId, language, choices } = checked.data;
  try {
    const db = await getDb();
    const saved = await getJob(db, jobId);
    if (!saved) return failed("This job is not saved any more.");
    const profile = await getProfile(db);
    if (!profile.fullName) return failed("Add your name and contact details first.");
    const result = await saveCvVersion(db, { job: saved.job, language, choices, profile });
    if (result.ok) revalidatePath(`/jobs/${jobId}`, "layout");
    return result;
  } catch (error) {
    // Only the kind of error: the whole one would repeat your CV.
    console.error("Saving the CV failed:", error instanceof Error ? error.name : "");
    return failed("The CV could not be saved. Try again.");
  }
}
