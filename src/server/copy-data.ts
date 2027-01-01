import { asc, getTableColumns, getTableName, max, sql } from "drizzle-orm";
import { type Database, hasLocalCopy } from "@/db/client";
import {
  applicationEvents, applications, companies, coverLetters, cvItems, cvVersions, fetchRuns, jobs,
  profile,
} from "@/db/schema";

// Small enough for one question: PostgreSQL takes 65,535 values at most.
const ROWS_AT_ONCE = 200;

// True while the online database is empty and this computer still has the data.
export async function isCopyWaiting(db: Database): Promise<boolean> {
  return Boolean(process.env.DATABASE_URL) && hasLocalCopy() && !(await hasData(db));
}

// The settings don't count, because opening a page already makes that row.
export async function hasData(db: Database): Promise<boolean> {
  for (const table of [jobs, cvItems, companies]) {
    if ((await db.$count(table)) > 0) return true;
  }
  return false;
}

// Copies everything, or nothing if something goes wrong. The rows keep their
// numbers, because other rows point to them.
export async function copyAllData(from: Database, to: Database): Promise<number> {
  // A table comes after the tables that it points to.
  const tables = [
    profile, companies, jobs, applications, applicationEvents, fetchRuns, cvItems, cvVersions,
    coverLetters,
  ] as const;
  return to.transaction(async (tx) => {
    // A row with empty settings can be there already.
    await tx.delete(profile);
    let total = 0;
    for (const table of tables) {
      // Main jobs first, because their copies point to them.
      const rows =
        table === jobs
          ? await from.select().from(jobs).orderBy(sql`${jobs.mainJobId} nulls first`, asc(jobs.id))
          : await from.select().from(table as typeof companies);
      for (let start = 0; start < rows.length; start += ROWS_AT_ONCE) {
        await tx
          .insert(table as typeof companies)
          .overridingSystemValue()
          .values(rows.slice(start, start + ROWS_AT_ONCE) as (typeof companies.$inferInsert)[]);
      }
      const saved = await tx.$count(table);
      if (saved !== rows.length) throw new Error(`${getTableName(table)}: ${saved} of ${rows.length} rows`);
      total += saved;

      // The next new row must get a number that is still free.
      if (table !== profile && rows.length > 0) {
        const { id } = getTableColumns(table as typeof companies);
        const [last] = await tx.select({ id: max(id) }).from(table as typeof companies);
        await tx.execute(
          sql`select setval(pg_get_serial_sequence(${getTableName(table)}, 'id'), ${last.id}::int)`,
        );
      }
    }
    return total;
  });
}

// The tables that somebody else could read through Supabase's public address.
export async function findOpenTables(db: Database): Promise<string[]> {
  const { rows } = (await db.execute(
    sql`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
  )) as unknown as { rows: { relname: string }[] };
  return rows.map((row) => row.relname);
}
