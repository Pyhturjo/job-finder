"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { cvKinds } from "@/db/schema";
import { type CvKind, readCvForm } from "@/lib/cv";
import { type CvDraft, findEntries } from "@/lib/cv-import/find-entries";
import { MAX_ENTRIES, MAX_FILE_MB } from "@/lib/cv-import/limits";
import { CvFileError, readCvFile } from "@/lib/cv-import/read-file";
import { findSame } from "@/lib/cv-import/find-same";
import { requireLogin } from "@/server/auth";
import { getCv, type ImportEntry, saveImport } from "@/server/cv";

// "sameAs" is the entry of your CV that looks like this one.
export type ImportDraft = CvDraft & { sameAs: number | null };
export type UploadState =
  | { error: string }
  | { id: number; fileName: string; drafts: ImportDraft[]; leftOver: string[] }
  | null;

// Reads the file in memory. It is not saved and not sent anywhere.
export async function uploadCv(_state: UploadState, form: FormData): Promise<UploadState> {
  await requireLogin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file first." };
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return { error: `This file is too big. The limit is ${MAX_FILE_MB} MB.` };
  }

  try {
    const lines = await readCvFile(file.name, new Uint8Array(await file.arrayBuffer()));
    const { drafts, leftOver } = findEntries(lines);
    if (drafts.length === 0) {
      return {
        error: "No parts were found. The app looks for headings such as “Education”, “Projects” or “Skills”.",
      };
    }
    const cv = await getCv(await getDb());
    return {
      id: Date.now(),
      fileName: file.name,
      drafts: drafts
        .slice(0, MAX_ENTRIES)
        .map((draft) => ({ ...draft, sameAs: findSame(draft, cv[draft.kind]) })),
      leftOver,
    };
  } catch (error) {
    if (error instanceof CvFileError) return { error: error.message };
    console.error("Reading the CV file failed:", error);
    return { error: "This file could not be read. Try again." };
  }
}

const importForm = z
  .array(
    z.object({
      kind: z.enum(cvKinds),
      values: z.record(z.string(), z.string()),
      replaces: z.number().int().positive().nullable(),
    }),
  )
  .min(1)
  .max(MAX_ENTRIES);

// Saves the entries that you checked. Returns a message when that is not possible.
export async function saveCvImport(
  entries: { kind: CvKind; values: Record<string, string>; replaces: number | null }[],
): Promise<string> {
  await requireLogin();
  const checked: ImportEntry[] = [];
  for (const { kind, values, replaces } of importForm.parse(entries)) {
    const input = readCvForm(kind, values);
    if (!input.success) return "Please check the marked entries.";
    checked.push({ kind, input: input.data, replaces });
  }

  try {
    const db = await getDb();
    const { summary } = await getCv(db);
    const added = checked.filter((entry) => entry.kind === "summary" && entry.replaces === null);
    if (added.length > 0 && added.length + summary.length > 1) {
      return "There can be only one “About me” text. Leave one out or move it to another part.";
    }
    await saveImport(db, checked);
  } catch (error) {
    console.error("Saving the CV failed:", error);
    return "This could not be saved. Try again.";
  }
  revalidatePath("/cv", "layout");
  redirect("/cv");
}
