import type { FetchResult } from "./fetch-jobs";

const boardNames = ["Arbeitnow", "Arbeitsagentur", "workingstudentjobs.de", "GitHub job list"];

// One line for each job board, and one for all companies together. Everybody can
// read the log of a public repository, so it has numbers only.
export function describeRun(results: FetchResult[]): string[] {
  const isBoard = (result: FetchResult) => boardNames.includes(result.name);
  const companies = results.filter((result) => !isBoard(result));
  const sum = (key: "found" | "new") => companies.reduce((total, one) => total + one[key], 0);
  const failed = companies.filter((company) => company.error).length;

  return [
    ...results
      .filter(isBoard)
      .map((board) => `${board.name}: ${board.error ?? `${board.found} jobs read, ${board.new} new`}`),
    `${companies.length} companies: ${sum("found")} jobs read, ${sum("new")} new, ${failed} could not be read`,
  ];
}

// One company with a broken page is normal, and the Companies page shows it. A
// job board that fails, or most companies at once, is worth an email.
export function hasFailed(results: FetchResult[]): boolean {
  const broken = results.filter((result) => result.error);
  return (
    broken.some((result) => boardNames.includes(result.name)) || broken.length > results.length / 2
  );
}
