"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import { applicationStatuses } from "@/db/schema";
import { saveNotes, setHidden, setStatus } from "@/server/applications";
import { requireLogin } from "@/server/auth";

const id = z.coerce.number().int().positive();

// Anyone can send any data to a server action, so we check it here again.
const statusForm = z.object({ jobId: id, status: z.enum(applicationStatuses) });
const hiddenForm = z.object({ jobId: id, hidden: z.enum(["yes", "no"]) });
const notesForm = z.object({ jobId: id, notes: z.string().max(20_000) });

export async function changeStatus(form: FormData): Promise<void> {
  await requireLogin();
  const { jobId, status } = statusForm.parse(Object.fromEntries(form));
  await setStatus(await getDb(), jobId, status);
  revalidatePath("/", "layout");
}

export async function changeHidden(form: FormData): Promise<void> {
  await requireLogin();
  const { jobId, hidden } = hiddenForm.parse(Object.fromEntries(form));
  await setHidden(await getDb(), jobId, hidden === "yes");
  revalidatePath("/", "layout");
}

export type NotesState = { notes: string; message: string; isError: boolean } | null;

export async function changeNotes(_state: NotesState, form: FormData): Promise<NotesState> {
  await requireLogin();
  const notes = String(form.get("notes") ?? "");
  const input = notesForm.safeParse(Object.fromEntries(form));
  if (!input.success) {
    return { notes, message: "These notes are too long to save.", isError: true };
  }
  try {
    await saveNotes(await getDb(), input.data.jobId, input.data.notes);
  } catch (error) {
    console.error("Saving notes failed:", error);
    return { notes, message: "The notes could not be saved. Try again.", isError: true };
  }
  revalidatePath("/jobs", "layout");
  return { notes, message: "Notes saved.", isError: false };
}
