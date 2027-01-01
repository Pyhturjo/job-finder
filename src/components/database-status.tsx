import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { getDb } from "@/db/client";
import { boardColumns } from "@/lib/board";
import { jobsUrl, readFilters } from "@/lib/job-filters";
import { statusLabels } from "@/lib/labels";
import { countByStatus, countChoices, countJobs, listJobs } from "@/server/jobs";
import { getProfile } from "@/server/profile";
import { BoardDrawing, CvDrawing, LanguageDrawing, SearchDrawing } from "./drawings";
import { Icon } from "./icons";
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
    const applications = boardColumns
      .filter((status) => byStatus[status])
      .map((status) => `${byStatus[status]} ${statusLabels[status].toLowerCase()}`)
      .join(", ");
    return { counts, newThisWeek: choices.posted[7], noGerman: noGerman.total, applications };
  } catch (error) {
    console.error("The database could not be opened:", error);
    return null;
  }
}

const looks = {
  soft: { card: "bg-soft", title: "bg-brand text-white", arrow: "bg-ink text-white" },
  dark: { card: "bg-ink text-white", title: "bg-white text-ink", arrow: "bg-brand text-white" },
  red: { card: "bg-brand text-white", title: "bg-white text-ink", arrow: "bg-ink text-white" },
};

// The whole card is one link, so you can press anywhere on it.
function StartCard({
  look,
  title,
  href,
  action,
  drawing,
  children,
}: {
  look: keyof typeof looks;
  title: string;
  href: string;
  action: string;
  drawing: ReactNode;
  children: ReactNode;
}) {
  const { card, title: titleLook, arrow } = looks[look];
  return (
    <li>
      <Link
        href={href}
        className={`group flex h-full min-h-48 flex-col justify-between gap-5 rounded-3xl border border-b-[6px] border-ink p-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand ${card}`}
      >
        <span className="flex items-start justify-between gap-4">
          <span>
            <strong className={`inline-block rounded-md px-2 py-0.5 text-2xl ${titleLook}`}>{title}</strong>
            <span className="mt-3 block max-w-64 text-lg leading-snug">{children}</span>
          </span>
          {drawing}
        </span>
        <span className="flex items-center gap-3 font-semibold underline-offset-4 group-hover:underline">
          <span className={`grid size-9 place-items-center rounded-full ${arrow}`}>
            <Icon name="next" />
          </span>
          {action}
        </span>
      </Link>
    </li>
  );
}

// The four cards of the start page: where to go, with the numbers of today.
export async function DatabaseStatus() {
  const numbers = await readNumbers();

  if (numbers === null) {
    return (
      <p role="alert" className="problem">
        The database could not be opened. Check your internet and close other windows that run
        this app. Then load the page again.
      </p>
    );
  }
  const { counts, newThisWeek, noGerman, applications } = numbers;
  if (counts.all === 0) {
    return <p>No jobs are saved yet. Press &quot;Fetch jobs&quot; to get the first ones.</p>;
  }

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2">
        <StartCard
          look="soft"
          title="Find a job"
          href="/jobs"
          action={`See all ${counts.studentSoftware} jobs`}
          drawing={<SearchDrawing />}
        >
          {counts.studentSoftware} jobs are open now. {newThisWeek} are from the last 7 days.
        </StartCard>
        <StartCard
          look="dark"
          title="No German needed"
          href={jobsUrl({ german: "none" })}
          action={`See these ${noGerman} jobs`}
          drawing={<LanguageDrawing />}
        >
          {noGerman} jobs say that you don&apos;t need German.
        </StartCard>
        <StartCard
          look="red"
          title="My CV"
          href="/cv"
          action="Open my CV"
          drawing={<CvDrawing />}
        >
          Fill it in once. The app compares it with each job and helps you change it to fit.
        </StartCard>
        <StartCard
          look="soft"
          title="My applications"
          href="/board"
          action="Open the board"
          drawing={<BoardDrawing />}
        >
          {applications || "Press Save on a job you like, and it waits for you on the board."}
        </StartCard>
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
