import { connection } from "next/server";
import { type Database, getDb } from "@/db/client";
import { requireLogin } from "./auth";

// For pages. It also checks the login, so no page can forget that.
// "connection" tells Next.js to run the page on every visit, so it
// never shows old data that was saved when the app was built.
export async function getPageDb(): Promise<Database> {
  await connection();
  await requireLogin();
  return getDb();
}
