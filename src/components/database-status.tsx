import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { jobsUrl, readFilters } from "@/lib/job-filters";
import { countChoices, countJobs, listJobs } from "@/server/jobs";
import { getProfile } from "@/server/profile";
import { focusOnColorStyle } from "./styles";

const GOAL = 30;

async function readNumbers() {
  // Count on every visit, not once when the app is built.
  await connection();
  try {
    const db = await getDb();
    const filters = readFilters({});
    const profile = await getProfile(db);
    const [counts, choices, noGerman] = await Promise.all([
      countJobs(db),
      countChoices(db, filters, profile),
      listJobs(db, { ...filters, german: "none" }, profile),
    ]);
    const shortcuts = [
      { label: "posted in the last 3 days", total: choices.posted[3], href: jobsUrl({ posted: "3" }) },
      { label: "posted in the last 7 days", total: choices.posted[7], href: jobsUrl({ posted: "7" }) },
      { label: "need no German", total: noGerman.total, href: jobsUrl({ german: "none" }) },
      { label: "are hybrid", total: choices.workplace.hybrid, href: jobsUrl({ workplace: "hybrid" }) },
    ];
    return { counts, shortcuts };
  } catch (error) {
    console.error("The database could not be opened:", error);
    return null;
  }
}

// The big number at the top of the start page. It stands on the blue ground.
export async function DatabaseStatus() {
  const numbers = await readNumbers();
  const lightLink = `font-medium underline underline-offset-4 hover:text-accent ${focusOnColorStyle}`;

  if (numbers === null) {
    return (
      <p role="alert" className="max-w-xl text-lg">
        The database could not be opened. Close other windows that run this app,
        then start it again.
      </p>
    );
  }
  const { counts, shortcuts } = numbers;
  if (counts.all === 0) {
    return (
      <p className="max-w-xl text-lg">
        No jobs are saved yet. Press &quot;Fetch jobs&quot; to get the first ones.
      </p>
    );
  }

  return (
    <>
      <div className="grid gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-end md:gap-16">
        <Link href="/jobs" className={`group block w-fit ${focusOnColorStyle}`}>
          <span className="block text-7xl leading-none font-semibold tracking-tight text-accent md:text-8xl">
            {counts.studentSoftware}
          </span>
          <span className="mt-2 block text-xl underline-offset-4 group-hover:underline">
            jobs are open now
          </span>
        </Link>
        <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {shortcuts.map(({ label, total, href }) => (
            <li key={href}>
              <Link
                href={href}
                className={`block h-full rounded-xl bg-white/10 p-4 transition-colors hover:bg-white/20 ${focusOnColorStyle}`}
              >
                <span className="block text-3xl font-semibold">{total}</span>
                <span className="text-sm">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {counts.studentSoftware < GOAL && (
        <p className="mt-3 max-w-xl">
          Why so few? {counts.all} open jobs are saved. {counts.student} of them are
          student jobs, and {counts.studentSoftware} of those are about software.{" "}
          <Link href="/companies" className={lightLink}>
            Follow more companies
          </Link>{" "}
          to find more.
        </p>
      )}
    </>
  );
}
