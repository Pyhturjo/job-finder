import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { jobsUrl, readFilters } from "@/lib/job-filters";
import { listJobs } from "@/server/jobs";
import { getProfile } from "@/server/profile";
import { JobList } from "./job-list";
import { linkStyle } from "./styles";

const SHOWN = 6;

// The jobs of this week that fit best and that you have not saved yet. Without
// skills in My CV or without new jobs, it shows the newest ones.
async function readBestJobs() {
  const db = await getDb();
  const profile = await getProfile(db);
  const best = { posted: "7", sort: "match", status: "new" } as const;
  const list = await listJobs(db, { ...readFilters({}), ...best }, profile);
  if (list.hasCv && list.total > 0) {
    return { ...list, title: "Best new jobs this week", href: jobsUrl(best) };
  }
  return { ...(await listJobs(db, readFilters({}), profile)), title: "Newest jobs", href: "/jobs" };
}

export async function BestJobs() {
  await connection();
  let list;
  try {
    list = await readBestJobs();
  } catch {
    // The top of the page already explains a problem with the database.
    return null;
  }
  if (list.rows.length === 0) return null;

  return (
    <section aria-labelledby="best">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="best" className="text-xl font-semibold">
          {list.title}
        </h2>
        <Link href={list.href} className={linkStyle}>
          See all {list.total}
        </Link>
      </div>
      {!list.hasCv && (
        <p className="mb-3">
          <Link href="/cv" className={linkStyle}>
            Add your skills to My CV
          </Link>
          , and the best jobs for you come first here.
        </p>
      )}
      <JobList jobs={list.rows.slice(0, SHOWN)} />
    </section>
  );
}
