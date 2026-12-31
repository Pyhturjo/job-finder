import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { countJobs, type JobCounts } from "@/server/jobs";
import { hintStyle, linkStyle } from "./styles";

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

export async function DatabaseStatus() {
  const counts = await readJobCounts();

  if (counts === null) {
    return (
      <p role="alert" className="text-red-700">
        The database could not be opened. Close other windows that run this app,
        then start it again.
      </p>
    );
  }
  if (counts.all === 0) {
    return <p>No jobs are saved yet. Press the button to get the first ones.</p>;
  }

  return (
    <>
      <p className="text-lg">
        <Link href="/jobs" className={linkStyle}>
          {counts.studentSoftware} student software jobs
        </Link>{" "}
        are open now.
      </p>
      {counts.studentSoftware < GOAL && (
        <p className={`mt-2 max-w-2xl ${hintStyle}`}>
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
