import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { jobsUrl, readFilters } from "@/lib/job-filters";
import { type JobStatus, statusLabels } from "@/lib/labels";
import { countByStatus, listJobs } from "@/server/jobs";
import { getProfile } from "@/server/profile";
import { JobList } from "./job-list";
import { cardStyle, focusStyle, linkStyle } from "./styles";

const NEWEST = 5;
const shownStatuses: JobStatus[] = ["saved", "applied", "interviewing", "offer"];

// The number at the top already explains a problem with the database, so these
// two parts just stay empty then.
async function orNull<T>(work: () => Promise<T>): Promise<T | null> {
  await connection();
  try {
    return await work();
  } catch {
    return null;
  }
}

export async function NewestJobs() {
  const list = await orNull(async () => {
    const db = await getDb();
    return listJobs(db, readFilters({}), await getProfile(db));
  });
  if (!list || list.rows.length === 0) return null;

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

export async function MyApplications() {
  const counts = await orNull(async () => countByStatus(await getDb()));
  if (!counts) return null;

  return (
    <section aria-labelledby="applications" className={cardStyle}>
      <h2 id="applications" className="text-lg font-semibold">
        My applications
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {shownStatuses.map((status) => (
          <li key={status}>
            <Link
              href={jobsUrl({ show: "all", status })}
              className={`block rounded-xl bg-page p-3 hover:bg-brand-soft ${focusStyle}`}
            >
              <span className="block text-2xl font-semibold">{counts[status] ?? 0}</span>
              <span className="text-sm">{statusLabels[status]}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
        <Link href="/board" className={linkStyle}>
          Open the board
        </Link>
        <Link href="/cities" className={linkStyle}>
          Compare cities
        </Link>
      </p>
    </section>
  );
}
