import { cache } from "react";
import { getJob } from "./jobs";
import { getPageDb } from "./request-db";

// For the pages of one job. The title and the page both need it, and "cache"
// reads it only once.
export const loadJob = cache(async (idText: string) => {
  const id = Number(idText);
  // PostgreSQL numbers end at 2147483647, so a bigger id can't exist.
  if (!/^\d{1,10}$/.test(idText) || id > 2_147_483_647) return null;
  return getJob(await getPageDb(), id);
});
