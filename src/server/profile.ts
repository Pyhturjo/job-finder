import type { Database } from "@/db/client";
import { profile } from "@/db/schema";

export type Profile = typeof profile.$inferSelect;
export type ProfileInput = Omit<typeof profile.$inferInsert, "id" | "createdAt">;

// There is always exactly one row. The first call creates it.
export async function getProfile(db: Database): Promise<Profile> {
  const [saved] = await db.select().from(profile);
  if (saved) return saved;

  await db.insert(profile).values({}).onConflictDoNothing();
  const [created] = await db.select().from(profile);
  return created;
}

export async function saveProfile(db: Database, input: Partial<ProfileInput>): Promise<void> {
  await db
    .insert(profile)
    .values(input)
    .onConflictDoUpdate({ target: profile.id, set: input });
}
