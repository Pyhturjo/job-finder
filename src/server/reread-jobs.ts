import { and, eq, inArray, isNull } from "drizzle-orm";
import type { Database } from "@/db/client";
import { jobs } from "@/db/schema";
import { parseJob } from "@/lib/parse";

// The job boards don't send every saved job again on each run. When a reading
// rule gets better, this gives the older saved jobs the better facts too.
export async function rereadBoardJobs(db: Database): Promise<number> {
  const saved = await db
    .select()
    .from(jobs)
    .where(and(inArray(jobs.source, ["arbeitnow", "arbeitsagentur"]), isNull(jobs.closedAt)));

  let changed = 0;
  for (const job of saved) {
    const facts = parseJob({
      title: job.title,
      location: job.locationRaw,
      text: job.descriptionText,
      // Only Arbeitnow says "remote" itself. The rest comes from the text.
      workplace: job.source === "arbeitnow" && job.workplace === "remote" ? "remote" : null,
      employmentType: null,
      // Arbeitnow's tags are not saved, so the earlier answer takes their place.
      tags: job.source === "arbeitnow" && job.isSoftware ? ["Software"] : [],
      minHours: null,
      maxHours: null,
    });
    const better = {
      city: facts.city,
      workplace: facts.workplace,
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
