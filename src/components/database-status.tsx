import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { jobsUrl, readFilters } from "@/lib/job-filters";
import { countByStatus, countChoices, countJobs, listJobs } from "@/server/jobs";
import { getProfile } from "@/server/profile";
import { linkStyle } from "./styles";

const GOAL = 30;

async function readNumbers() {
  // Count on every visit, not once when the app is built.
  await connection();
  try {
    const db = await getDb();
    const filters = readFilters({});
    const profile = await getProfile(db);
    const [counts, choices, noGerman, byStatus] = await Promise.all([
      countJobs(db),
      countChoices(db, filters, profile),
      listJobs(db, { ...filters, german: "none" }, profile),
      countByStatus(db),
    ]);
    const numbers = [
      { label: "open jobs", total: counts.studentSoftware, href: "/jobs" },
      { label: "new this week", total: choices.posted[7], href: jobsUrl({ posted: "7" }) },
      { label: "without German", total: noGerman.total, href: jobsUrl({ german: "none" }) },
      { label: "saved", total: byStatus.saved ?? 0, href: "/board" },
      { label: "applied", total: byStatus.applied ?? 0, href: "/board" },
      { label: "interviewing", total: byStatus.interviewing ?? 0, href: "/board" },
    ];
    return { counts, numbers };
  } catch (error) {
    console.error("The database could not be opened:", error);
    return null;
  }
}

// One row of numbers on the start page. Each one opens its list.
export async function DatabaseStatus() {
  const saved = await readNumbers();

  if (saved === null) {
    return (
      <p role="alert" className="problem">
        The database could not be opened. Check your internet and close other windows that run
        this app. Then load the page again.
      </p>
    );
  }
  const { counts, numbers } = saved;
  if (counts.all === 0) {
    return <p>No jobs are saved yet. Press &quot;Fetch jobs&quot; to get the first ones.</p>;
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
        {numbers.map(({ label, total, href }) => (
          <li key={label} className="bg-white">
            <Link
              href={href}
              className="flex h-full items-baseline gap-2 px-4 py-3 hover:bg-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
            >
              <span className="text-xl font-bold tabular-nums">{total}</span>
              <span className="text-sm">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      {counts.studentSoftware < GOAL && (
        <p className="mt-3">
          Why so few? {counts.all} open jobs are saved. {counts.student} of them are
          student jobs, and {counts.studentSoftware} of those are about software.{" "}
          <Link href="/companies" className={linkStyle}>
            Follow more companies
          </Link>{" "}
          to find more.
        </p>
      )}
    </>
  );
}
