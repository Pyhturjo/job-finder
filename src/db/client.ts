import { mkdir } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import { migrate as migratePostgres } from "drizzle-orm/node-postgres/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { Pool } from "pg";
import journal from "../../drizzle/meta/_journal.json";
import * as schema from "./schema";

// The rest of the app uses this type, so it doesn't matter which database runs.
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export type OpenDatabase = {
  db: Database;
  close: () => Promise<void>;
};

const migrationsFolder = path.join(process.cwd(), "drizzle");
const localFolder = path.join(process.cwd(), "data", "db");

// PGlite: a small PostgreSQL that runs inside the app.
// Without a folder it lives in memory only, which is useful for tests.
export async function openPglite(folder?: string): Promise<OpenDatabase> {
  if (folder) await mkdir(folder, { recursive: true });
  const client = await PGlite.create(folder);
  const db = drizzlePglite(client, { schema });
  await migratePglite(db, { migrationsFolder });
  return { db, close: () => client.close() };
}

// A normal PostgreSQL server, for example Supabase.
export async function openPostgres(url: string): Promise<OpenDatabase> {
  const pool = new Pool({ connectionString: url });
  const db = drizzlePostgres(pool, { schema });
  await migratePostgres(db, { migrationsFolder });
  return { db, close: () => pool.end() };
}

export function openDatabase(
  url = process.env.DATABASE_URL,
  folder = localFolder,
): Promise<OpenDatabase> {
  return url ? openPostgres(url) : openPglite(folder);
}

// Next.js reloads files while we work on them. Keeping the open database on
// globalThis stops it from being opened twice, which PGlite does not allow.
const store = globalThis as typeof globalThis & {
  jobFinderDatabase?: Promise<OpenDatabase>;
  jobFinderMigrations?: number;
};

// The database stays open during a reload, so new migrations have to run on it
// then. Without this, every change of the tables would need a restart.
async function updateTables(opening: Promise<OpenDatabase>): Promise<OpenDatabase> {
  const open = await opening;
  try {
    if (process.env.DATABASE_URL) {
      await migratePostgres(open.db as Parameters<typeof migratePostgres>[0], { migrationsFolder });
    } else {
      await migratePglite(open.db as Parameters<typeof migratePglite>[0], { migrationsFolder });
    }
    return open;
  } catch (error) {
    await open.close();
    throw error;
  }
}

export async function getDb(): Promise<Database> {
  const count = journal.entries.length;
  if (store.jobFinderDatabase && store.jobFinderMigrations !== count) {
    store.jobFinderDatabase = updateTables(store.jobFinderDatabase);
  }
  store.jobFinderDatabase ??= openDatabase();
  store.jobFinderMigrations = count;
  try {
    return (await store.jobFinderDatabase).db;
  } catch (error) {
    // Forget the failed attempt so the next request can try again.
    store.jobFinderDatabase = undefined;
    throw error;
  }
}
