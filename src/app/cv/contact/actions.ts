"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import { contactSchema } from "@/lib/forms";
import { requireLogin } from "@/server/auth";
import { saveProfile } from "@/server/profile";

export type ContactState = {
  values: Record<string, string>;
  message: string;
  isError: boolean;
} | null;

export async function saveContact(_state: ContactState, form: FormData): Promise<ContactState> {
  await requireLogin();
  const values = Object.fromEntries(
    [...form].filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  const input = contactSchema.safeParse(values);
  if (!input.success) {
    const errors = z.flattenError(input.error, (issue) => issue.message).fieldErrors;
    return { values, message: Object.values(errors).flat().join(" "), isError: true };
  }
  try {
    await saveProfile(await getDb(), input.data);
  } catch (error) {
    // Only the kind of error: the whole one would repeat your contact details.
    console.error("Saving the contact details failed:", error instanceof Error ? error.name : "");
    return { values, message: "This could not be saved. Try again.", isError: true };
  }
  revalidatePath("/", "layout");
  return { values, message: "Saved.", isError: false };
}
