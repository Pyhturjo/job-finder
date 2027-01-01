import { existsSync } from "node:fs";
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
import { buildDatabaseUrl, explainProblem } from "./online-url";
import * as schema from "./schema";
import { supabaseCertificates } from "./supabase-ca";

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
  const isSupabase = /\.supabase\.(?:com|co)$/.test(new URL(url).hostname);
  const pool = new Pool({
    connectionString: url,
    max: 5,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 15_000,
    ssl: isSupabase ? { ca: supabaseCertificates } : undefined,
  });
  // A connection that breaks while nobody uses it must not stop the app.
  pool.on("error", (error) => console.error("A database connection was lost:", error.message));
  try {
    const db = drizzlePostgres(pool, { schema });
    await migratePostgres(db, { migrationsFolder });
    return { db, close: () => pool.end() };
  } catch (error) {
    await pool.end();
    throw error;
  }
}

export function openDatabase(
  url = process.env.DATABASE_URL,
  folder = localFolder,
): Promise<OpenDatabase> {
  return url
    ? openPostgres(buildDatabaseUrl(url, process.env.DATABASE_PASSWORD))
    : openPglite(folder);
}

// Next.js reloads files while we work on them. Keeping the open database on
// globalThis stops it from being opened twice, which PGlite does not allow.
const store = globalThis as typeof globalThis & {
  jobFinderDatabase?: Promise<OpenDatabase>;
  jobFinderMigrations?: number;
  jobFinderUrl?: string;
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

// Opens the database on this computer, next to the online one. Null when there is none.
export async function openLocalCopy(folder = localFolder): Promise<OpenDatabase | null> {
  return hasLocalCopy(folder) ? openPglite(folder) : null;
}

export function hasLocalCopy(folder = localFolder): boolean {
  return existsSync(path.join(folder, "PG_VERSION"));
}

export async function getDb(): Promise<Database> {
  const count = journal.entries.length;
  // Next.js reads .env.local again when it changes. Then the other database is needed.
  const url = process.env.DATABASE_URL ?? "";
  if (store.jobFinderDatabase && store.jobFinderUrl !== undefined && store.jobFinderUrl !== url) {
    const old = store.jobFinderDatabase;
    store.jobFinderDatabase = old
      .then((open) => open.close())
      .catch(() => {})
      .then(() => openDatabase());
    store.jobFinderMigrations = count;
  }
  store.jobFinderUrl = url;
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
    const reason = process.env.DATABASE_URL && explainProblem(error);
    if (reason) console.error(reason);
    throw error;
  }
}
