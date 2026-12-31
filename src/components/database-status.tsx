import { connection } from "next/server";
import { getDb } from "@/db/client";
import { countJobs } from "@/server/jobs";

async function readJobCount(): Promise<number | null> {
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
  const jobCount = await readJobCount();

  if (jobCount === null) {
    return (
      <p role="alert" className="text-red-700">
        The database could not be opened. Close other windows that run this app,
        then start it again.
      </p>
    );
  }

  return <p>Database is working. Jobs saved: {jobCount}</p>;
}
