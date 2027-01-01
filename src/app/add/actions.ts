"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { pastedJobSchema } from "@/lib/forms";
import { requireLogin } from "@/server/auth";
import { addPastedJob } from "@/server/manual-jobs";

export type AddJobState = {
  values: Record<string, string>; // what you typed, so nothing is lost
  errors: Record<string, string[] | undefined>;
  message: string;
} | null;

export async function addJob(_state: AddJobState, form: FormData): Promise<AddJobState> {
  await requireLogin();
  const values = Object.fromEntries(
    ["title", "company", "location", "url", "description"].map((name) => [
      name,
      String(form.get(name) ?? ""),
    ]),
  );
  const input = pastedJobSchema.safeParse(values);
  if (!input.success) {
    return {
      values,
      errors: z.flattenError(input.error).fieldErrors,
      message: "Please check the marked fields.",
    };
  }

  let id: number;
  try {
    ({ id } = await addPastedJob(await getDb(), input.data));
  } catch (error) {
    console.error("Adding a job failed:", error);
    return { values, errors: {}, message: "The job could not be saved. Try again." };
  }
  revalidatePath("/", "layout");
  redirect(`/jobs/${id}`);
}
