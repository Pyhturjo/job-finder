import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { countJobs, type JobCounts } from "@/server/jobs";
import { focusOnColorStyle } from "./styles";

const GOAL = 30;

async function readJobCounts(): Promise<JobCounts | null> {
  // Count on every visit, not once when the app is built.
  await connection();
  try {
    return await countJobs(await getDb());
  } catch (error) {
    console.error("The database could not be opened:", error);
    return null;
  }
}

// The big number at the top of the start page. It stands on the blue ground.
export async function DatabaseStatus() {
  const counts = await readJobCounts();
  const lightLink = `font-medium underline underline-offset-4 hover:text-accent ${focusOnColorStyle}`;

  if (counts === null) {
    return (
      <p role="alert" className="max-w-xl text-lg">
        The database could not be opened. Close other windows that run this app,
        then start it again.
      </p>
    );
  }
  if (counts.all === 0) {
    return (
      <p className="max-w-xl text-lg">
        No jobs are saved yet. Press &quot;Fetch jobs&quot; to get the first ones.
      </p>
    );
  }

  return (
    <>
      <Link href="/jobs" className={`group block w-fit ${focusOnColorStyle}`}>
        <span className="block text-7xl leading-none font-semibold tracking-tight text-accent tabular-nums md:text-8xl">
          {counts.studentSoftware}
        </span>
        <span className="mt-2 block text-xl underline-offset-4 group-hover:underline">
          jobs are open now
        </span>
      </Link>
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
