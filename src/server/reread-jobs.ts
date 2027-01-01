import { and, eq, inArray, isNull } from "drizzle-orm";
import type { Database } from "@/db/client";
import { jobs } from "@/db/schema";
import { parseJob } from "@/lib/parse";
import { readNiceSkills } from "@/lib/parse/nice-skills";

// The job boards don't send every saved job again on each run, and nobody sends
// the jobs you pasted. When a reading
// rule gets better, this gives the older saved jobs the better facts too.
export async function rereadBoardJobs(db: Database): Promise<number> {
  const saved = await db
    .select()
    .from(jobs)
    .where(and(inArray(jobs.source, ["arbeitnow", "arbeitsagentur", "manual"]), isNull(jobs.closedAt)));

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
    const skills = {
      skills: facts.skills,
      niceSkills: readNiceSkills(job.title, job.descriptionHtml, facts.skills),
    };
    // You may have typed the other facts of a pasted job yourself.
    const better = job.source === "manual" ? skills : {
      ...skills,
      city: facts.city,
      workplace: facts.workplace,
      isSoftware: facts.isSoftware,
      minHours: facts.minHours,
      maxHours: facts.maxHours,
      germanLevel: facts.germanLevel,
      germanSource: facts.germanSource,
    };
    const isSame = Object.entries(better).every(
      ([key, value]) => String(value) === String(job[key as keyof typeof job]),
    );
    if (isSame) continue;
    await db.update(jobs).set(better).where(eq(jobs.id, job.id));
    changed += 1;
  }
  return changed;
}
