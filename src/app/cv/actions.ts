"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { cvKinds } from "@/db/schema";
import { cvFieldNames, readCvForm } from "@/lib/cv";
import { requireLogin } from "@/server/auth";
import { addCvItem, changeCvItem, deleteCvItem, moveCvItem } from "@/server/cv";

export type CvFormState = {
  values: Record<string, string>; // what you typed, so nothing is lost
  errors: Record<string, string[] | undefined>;
  message: string;
} | null;

const id = z.coerce.number().int().positive();
const target = z.object({ kind: z.enum(cvKinds), itemId: id.optional() });
const moveForm = z.object({ itemId: id, step: z.enum(["up", "down"]) });

// Adds an entry or, when the form has an id, changes it.
export async function saveCvEntry(_state: CvFormState, form: FormData): Promise<CvFormState> {
  await requireLogin();
  const { kind, itemId } = target.parse({
    kind: form.get("kind"),
    itemId: form.get("itemId") ?? undefined,
  });
  const values = Object.fromEntries(
    cvFieldNames.map((name) => [name, String(form.get(name) ?? "")]),
  );
  const input = readCvForm(kind, values);
  if (!input.success) {
    return {
      values,
      errors: z.flattenError(input.error).fieldErrors,
      message: "Please check the marked fields.",
    };
  }

  try {
    const db = await getDb();
    if (itemId === undefined) {
      await addCvItem(db, kind, input.data);
    } else if (!(await changeCvItem(db, itemId, kind, input.data))) {
      return { values, errors: {}, message: "This entry was deleted. Copy your text and add it again." };
    }
  } catch (error) {
    console.error("Saving the CV failed:", error);
    return { values, errors: {}, message: "This could not be saved. Try again." };
  }
  revalidatePath("/cv", "layout");
  redirect(`/cv#${kind}`);
}

export async function removeCvEntry(form: FormData): Promise<void> {
  await requireLogin();
  const { kind, itemId } = target.required().parse(Object.fromEntries(form));
  await deleteCvItem(await getDb(), itemId);
  revalidatePath("/cv", "layout");
  redirect(`/cv#${kind}`);
}

export async function moveCvEntry(form: FormData): Promise<void> {
  await requireLogin();
  const { itemId, step } = moveForm.parse(Object.fromEntries(form));
  await moveCvItem(await getDb(), itemId, step === "up" ? -1 : 1);
  revalidatePath("/cv", "layout");
}
