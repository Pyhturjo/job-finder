import { connection } from "next/server";
import { getDb } from "@/db/client";
import { dailyRunsPage } from "@/lib/labels";
import { lastGoodFetch } from "@/server/fetch-run";
import { cardStyle, hintStyle, linkStyle } from "./styles";

const HOUR = 3_600_000;
const LATE_HOURS = 36;

function formatHours(hours: number): string {
  if (hours < 1) return "less than an hour ago";
  if (hours < 48) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  return `${Math.floor(hours / 24)} days ago`;
}

// Online, the search runs every morning on GitHub. This shows that it still does.
export async function LastSearch() {
  await connection();
  let last: Date | null;
  try {
    last = await lastGoodFetch(await getDb());
  } catch {
    // The top of the page already explains a problem with the database.
    return null;
  }
  const hours = last ? Math.floor((Date.now() - last.getTime()) / HOUR) : null;

  return (
    <section aria-labelledby="search" className={cardStyle}>
      <h2 id="search" className="text-lg font-semibold">
        New jobs every morning
      </h2>
      <p className="mt-2">Last search: {hours === null ? "not yet" : formatHours(hours)}</p>
      {hours !== null && hours >= LATE_HOURS && (
        <p className="problem mt-2">The daily search did not run. Look at the runs on GitHub.</p>
      )}
      <p className={`mt-2 ${hintStyle}`}>
        To search now, press &quot;Run workflow&quot; on the{" "}
        <a href={dailyRunsPage} target="_blank" rel="noreferrer" className={linkStyle}>
          page of the daily search
        </a>
        .
      </p>
    </section>
  );
}
