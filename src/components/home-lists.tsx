import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { readFilters } from "@/lib/job-filters";
import { listJobs } from "@/server/jobs";
import { getProfile } from "@/server/profile";
import { JobList } from "./job-list";
import { linkStyle } from "./styles";

const NEWEST = 5;

export async function NewestJobs() {
  await connection();
  let list;
  try {
    const db = await getDb();
    list = await listJobs(db, readFilters({}), await getProfile(db));
  } catch {
    // The top of the page already explains a problem with the database.
    return null;
  }
  if (list.rows.length === 0) return null;

  return (
    <section aria-labelledby="newest">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 id="newest" className="text-xl font-semibold">
          Newest jobs
        </h2>
        <Link href="/jobs" className={linkStyle}>
          See all {list.total}
        </Link>
      </div>
      <JobList jobs={list.rows.slice(0, NEWEST)} />
    </section>
  );
}
