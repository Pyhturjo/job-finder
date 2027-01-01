"use server";

import { z } from "zod";
import { getDb } from "@/db/client";
import { documentLanguages } from "@/db/schema";
import { requireLogin } from "@/server/auth";
import { saveLetter } from "@/server/documents";

const inputSchema = z.object({
  jobId: z.number().int().positive().max(2_147_483_647),
  language: z.enum(documentLanguages),
  body: z.string().trim().min(1).max(10_000),
});

export async function keepLetter(input: z.input<typeof inputSchema>): Promise<boolean> {
  await requireLogin();
  const checked = inputSchema.safeParse(input);
  if (!checked.success) return false;
  try {
    await saveLetter(await getDb(), checked.data);
    return true;
  } catch (error) {
    console.error("Saving the letter failed:", error instanceof Error ? error.name : "");
    return false;
  }
}
