"use server";

import { revalidatePath } from "next/cache";
import { getDb, openLocalCopy } from "@/db/client";
import { requireLogin } from "@/server/auth";
import { copyAllData, findOpenTables, hasData } from "@/server/copy-data";
import { getFetchStatus } from "@/server/fetch-run";

export type CopyState = { message: string; isDone: boolean } | null;

let isCopying = false;

export async function copyToOnline(): Promise<CopyState> {
  await requireLogin();
  const problem = (message: string) => ({ message, isDone: false });
  if (!process.env.DATABASE_URL) return problem("The app does not use an online database yet.");
  if (getFetchStatus().isRunning) {
    return problem("The app is looking for new jobs. Try again when it has finished.");
  }
  if (isCopying) return problem("The app is already copying. Please wait.");

  isCopying = true;
  try {
    const online = await getDb();
    if ((await findOpenTables(online)).length > 0) {
      return problem("Not every online table is protected, so nothing was copied.");
    }
    if (await hasData(online)) {
      return problem("The online database already has data, so nothing was copied.");
    }
    const local = await openLocalCopy();
    if (!local) return problem("There is no data on this computer.");
    try {
      const total = await copyAllData(local.db, online);
      revalidatePath("/", "layout");
      return { message: `Done. ${total.toLocaleString("en-GB")} entries were copied.`, isDone: true };
    } finally {
      await local.close();
    }
  } catch (error) {
    // Not the whole error: it could repeat your data.
    console.error("Copying failed:", error instanceof Error ? error.name : "unknown error");
    return problem("This did not work, and nothing was copied. Your data on this computer is safe. Please try again.");
  } finally {
    isCopying = false;
  }
}
