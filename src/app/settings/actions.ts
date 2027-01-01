"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import { profileSchema } from "@/lib/forms";
import { requireLogin } from "@/server/auth";
import { deleteAllData } from "@/server/my-data";
import { saveProfile } from "@/server/profile";

export type SettingsState = {
  values: Record<string, string>;
  message: string;
  isError: boolean;
} | null;

export async function changeSettings(
  _state: SettingsState,
  form: FormData,
): Promise<SettingsState> {
  await requireLogin();
  const values = Object.fromEntries(
    [...form].filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  const input = profileSchema.safeParse(values);
  if (!input.success) {
    const message = z.flattenError(input.error, (issue) => issue.message).fieldErrors;
    return { values, message: Object.values(message).flat().join(" "), isError: true };
  }
  try {
    await saveProfile(await getDb(), input.data);
  } catch (error) {
    console.error("Saving settings failed:", error);
    return { values, message: "The settings could not be saved. Try again.", isError: true };
  }
  revalidatePath("/", "layout");
  // Show the names we saved, for example "München" for "Munich".
  return {
    values: { ...values, cities: input.data.cities.join(", ") },
    message: "Settings saved.",
    isError: false,
  };
}

export type DeleteState = { message: string; isError: boolean } | null;

export async function deleteEverything(_state: DeleteState, form: FormData): Promise<DeleteState> {
  await requireLogin();
  if (form.get("confirm") !== "DELETE") {
    return { message: "Nothing was deleted. Type DELETE in capital letters.", isError: true };
  }
  try {
    await deleteAllData(await getDb());
  } catch (error) {
    console.error("Deleting failed:", error);
    return { message: "Nothing was deleted, because something went wrong.", isError: true };
  }
  revalidatePath("/", "layout");
  return { message: "Everything was deleted.", isError: false };
}
