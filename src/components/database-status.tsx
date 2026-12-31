import { connection } from "next/server";
import { getDb } from "@/db/client";
import { countJobs, type JobCounts } from "@/server/jobs";

async function readJobCounts(): Promise<JobCounts | null> {
  try {
    return await countJobs(await getDb());
  } catch (error) {
    console.error("The database could not be opened:", error);
    return null;
  }
}

export async function DatabaseStatus() {
  // Read the number on every visit, not once when the app is built.
  await connection();
  const counts = await readJobCounts();

  if (counts === null) {
    return (
      <p role="alert" className="text-red-700">
        The database could not be opened. Close other windows that run this app,
        then start it again.
      </p>
    );
  }

  return (
    <p>
      Jobs saved: {counts.all}. Student software jobs: {counts.studentSoftware}.
    </p>
  );
}
