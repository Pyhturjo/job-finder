import { and, asc, eq, max } from "drizzle-orm";
import type { Database } from "@/db/client";
import { cvItems, cvKinds } from "@/db/schema";
import type { CvInput, CvKind } from "@/lib/cv";

export type CvItem = typeof cvItems.$inferSelect;

// The whole CV, with a list for every part, also for the empty ones.
export async function getCv(db: Database): Promise<Record<CvKind, CvItem[]>> {
  const items = await db.select().from(cvItems).orderBy(asc(cvItems.sortOrder), asc(cvItems.id));
  return Object.fromEntries(
    cvKinds.map((kind) => [kind, items.filter((item) => item.kind === kind)]),
  ) as Record<CvKind, CvItem[]>;
}

export async function getCvItem(db: Database, id: number): Promise<CvItem | null> {
  const [item] = await db.select().from(cvItems).where(eq(cvItems.id, id));
  return item ?? null;
}

// A new entry goes to the end of its part.
export async function addCvItem(db: Database, kind: CvKind, input: CvInput): Promise<void> {
  const [{ last }] = await db
    .select({ last: max(cvItems.sortOrder) })
    .from(cvItems)
    .where(eq(cvItems.kind, kind));
  await db.insert(cvItems).values({ ...input, kind, sortOrder: (last ?? 0) + 1 });
}

// Returns false when the entry does not exist any more.
export async function changeCvItem(
  db: Database,
  id: number,
  kind: CvKind,
  input: CvInput,
): Promise<boolean> {
  const changed = await db
    .update(cvItems)
    .set(input)
    .where(and(eq(cvItems.id, id), eq(cvItems.kind, kind)))
    .returning({ id: cvItems.id });
  return changed.length > 0;
}

export async function deleteCvItem(db: Database, id: number): Promise<void> {
  await db.delete(cvItems).where(eq(cvItems.id, id));
}

// Moves an entry one place up or down inside its part.
export async function moveCvItem(db: Database, id: number, step: -1 | 1): Promise<void> {
  await db.transaction(async (tx) => {
    const [item] = await tx.select().from(cvItems).where(eq(cvItems.id, id));
    if (!item) return;
    const part = await tx
      .select({ id: cvItems.id })
      .from(cvItems)
      .where(eq(cvItems.kind, item.kind))
      .orderBy(asc(cvItems.sortOrder), asc(cvItems.id));
    const from = part.findIndex((other) => other.id === id);
    const to = from + step;
    if (to < 0 || to >= part.length) return;

    [part[from], part[to]] = [part[to], part[from]];
    for (const [index, other] of part.entries()) {
      await tx.update(cvItems).set({ sortOrder: index + 1 }).where(eq(cvItems.id, other.id));
    }
  });
}

export type ImportEntry = { kind: CvKind; input: CvInput; replaces: number | null };

// Saves many entries together: all of them or, after a problem, none.
export async function saveImport(db: Database, entries: ImportEntry[]): Promise<void> {
  await db.transaction(async (tx) => {
    for (const { kind, input, replaces } of entries) {
      const isChanged = replaces !== null && (await changeCvItem(tx, replaces, kind, input));
      if (!isChanged) await addCvItem(tx, kind, input);
    }
  });
}
