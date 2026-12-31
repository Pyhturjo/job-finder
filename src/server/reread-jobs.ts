import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/db/client";
import { jobs } from "@/db/schema";
import { parseJob } from "@/lib/parse";

// Only the newest Arbeitnow pages are loaded again on each run. When a reading
// rule gets better, this gives the older saved jobs the better facts too.
export async function rereadArbeitnowJobs(db: Database): Promise<number> {
  const saved = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.source, "arbeitnow"), isNull(jobs.closedAt)));

  let changed = 0;
  for (const job of saved) {
    const facts = parseJob({
      title: job.title,
      location: job.locationRaw,
      text: job.descriptionText,
      isRemote: job.isRemote,
      employmentType: null,
      // The tags are not saved, so the earlier answer takes their place.
      tags: job.isSoftware ? ["Software"] : [],
      minHours: null,
      maxHours: null,
    });
    const better = {
      city: facts.city,
      isSoftware: facts.isSoftware,
      minHours: facts.minHours,
      maxHours: facts.maxHours,
      germanLevel: facts.germanLevel,
      germanSource: facts.germanSource,
    };
    const isSame = (Object.keys(better) as (keyof typeof better)[]).every(
      (key) => better[key] === job[key],
    );
    if (isSame) continue;
    await db.update(jobs).set(better).where(eq(jobs.id, job.id));
    changed += 1;
  }
  return changed;
}
