import type { Database } from "@/db/client";
import { cvItems, jobs } from "@/db/schema";
import { type Me, readMe } from "@/lib/match";
import type { Profile } from "./profile";

// The columns that the score needs.
export const matchColumns = {
  jobKind: jobs.jobKind,
  skills: jobs.skills,
  niceSkills: jobs.niceSkills,
  germanLevel: jobs.germanLevel,
  germanSource: jobs.germanSource,
  city: jobs.city,
  workplace: jobs.workplace,
  minHours: jobs.minHours,
  maxHours: jobs.maxHours,
};

export async function getMe(db: Database, profile: Profile): Promise<Me> {
  return readMe(await db.select().from(cvItems), profile);
}
