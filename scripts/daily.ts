// The daily job search. GitHub Actions runs it, see .github/workflows/daily.yml.
// When it ends with an error, GitHub sends an email.
import { openDatabase } from "@/db/client";
import { explainProblem } from "@/db/online-url";
import { describeRun, hasFailed } from "@/server/daily";
import { fetchAll } from "@/server/fetch-jobs";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Add it in the repository: Settings > Secrets and variables > Actions.");
  }
  const { db, close } = await openDatabase();
  try {
    const results = await fetchAll(db);
    for (const line of describeRun(results)) console.log(line);
    if (hasFailed(results)) process.exitCode = 1;
  } finally {
    await close();
  }
}

main().catch((error) => {
  // A database error repeats the whole query, and the log is public.
  const isQuery = error instanceof Error && error.message.startsWith("Failed query");
  const reason = explainProblem(error) ?? (isQuery ? "The database refused a query." : String(error));
  console.error(reason);
  process.exitCode = 1;
});
