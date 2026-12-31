import { readJobKind } from "./parse/job-kind";
import { readIsInGermany } from "./parse/place";
import { isSoftwareJob } from "./parse/software";

export type GuessedJob = { title: string; company: string; location: string };

// Finds the title, company and city at the top of a copied post. Job pages show
// them as short lines next to each other. An empty text means "not found".
export function guessPastedJob(text: string): GuessedJob {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 15);
  const isShort = (line: string) => line.length <= 120 && !/[.!?]$/.test(line);

  const isStudentTitle = (line: string) => isShort(line) && readJobKind(line) === "student";
  let at = lines.findIndex(isStudentTitle);
  if (at < 0) at = lines.findIndex((line) => isShort(line) && isSoftwareJob(line));
  if (at < 0) return { title: "", company: "", location: "" };

  // "Berlin, Germany · 2 weeks ago · 50 applicants" has the city first.
  const firstPart = (line: string) => line.split(/\s*[·•|]\s*/)[0];
  const isPlace = (line: string) => isShort(line) && readIsInGermany(firstPart(line)) === true;
  const near = lines.slice(Math.max(0, at - 2), at + 4).filter((line) => line !== lines[at]);
  const place = near.find((line) => isPlace(line) && !/GmbH|(?:^|\s)(?:AG|SE|KG)$/.test(line));

  // Some pages show the company above the title and others below it.
  const company = [lines[at + 1], lines[at - 1]].find(
    (line) => line && line !== place && line !== lines[at] && isShort(line) && line.length <= 80,
  );
  return {
    title: lines[at],
    company: company ? firstPart(company) : "",
    location: place ? firstPart(place) : "",
  };
}
