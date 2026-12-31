import type { RawJob } from "@/lib/sources/types";

export type JobIdentity = {
  source: RawJob["source"];
  title: string;
  companyName: string;
  city: string | null;
};

function companyKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/(?<!\p{L})(?:gmbh|ag|se|kg|kgaa|ohg|ug|e\.?\s?v\.?|co\.?|inc\.?|ltd\.?)(?!\p{L})/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function titleWords(title: string): Set<string> {
  const clean = title
    .toLowerCase()
    .replace(/\(?\s*[mwfdxi]\s*[/|]\s*[mwfdxi]\s*[/|]\s*[mwfdxi]\s*\)?/g, " ")
    .replace(/\((?:all genders|gn)\)/g, " ")
    .replace(/werkstudent(?:[:*_/]?-?in(?:nen)?)?/g, "werkstudent");
  return new Set(clean.match(/[\p{L}\p{N}+#]+/gu) ?? []);
}

// From 0 (no shared words) to 1 (the same words).
function titleSimilarity(a: string, b: string): number {
  const first = titleWords(a);
  const second = titleWords(b);
  const shared = [...first].filter((word) => second.has(word)).length;
  const total = new Set([...first, ...second]).size;
  return total === 0 ? 0 : shared / total;
}

export function isSameJob(a: JobIdentity, b: JobIdentity): boolean {
  return (
    a.source !== b.source &&
    a.city !== null &&
    a.city === b.city &&
    companyKey(a.companyName) === companyKey(b.companyName) &&
    titleSimilarity(a.title, b.title) >= 0.75
  );
}

// Which copy should you see? A smaller number is better. The company's own page
// comes first. The last two send no text.
export function sourceRank(source: RawJob["source"]): number {
  if (source === "workingstudentjobs") return 2;
  if (source === "githublist") return 3;
  return source === "arbeitnow" || source === "arbeitsagentur" || source === "manual" ? 1 : 0;
}
