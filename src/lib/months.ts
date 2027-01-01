// Months are saved as "2026-10", or as "2026" when only the year is known.
const names = [
  "jan|january|januar|jänner", "feb|february|februar", "mar|march|mär|märz|maerz|mrz", "apr|april",
  "may|mai", "jun|june|juni", "jul|july|juli", "aug|august", "sep|sept|september",
  "oct|october|okt|oktober", "nov|november", "dec|december|dez|dezember",
];
const nameOf = names.map((list) => list.split("|"));
const anyName = names.join("|").split("|").sort((a, b) => b.length - a.length).join("|");

// "Oct 2024", "10/2024", "2024-10" or "2024"
const date = `(?:(?:(?:\\d{1,2}\\.?\\s+)?(?:${anyName})\\.?,?\\s*(?:['’]\\d\\d|(?:19|20)\\d\\d))|(?:0?[1-9]|1[0-2])\\s?[/.]\\s?(?:19|20)\\d\\d|(?:19|20)\\d\\d-(?:0[1-9]|1[0-2])(?!\\d)|(?:19|20)\\d\\d)`;
const wholeDate = new RegExp(`^${date}$`, "iu");
const today = "present|current|currently|today|now|ongoing|continuing|running|heute|aktuell|jetzt|laufend";
const period = new RegExp(
  `(?<![\\p{L}\\d./-])(?:(?<since>since|seit|from|ab)\\s+)?(?<start>${date})(?:\\s*(?:[-–—−]+|to|until|till|bis)\\s*(?:(?<end>${date})|(?<open>${today})))?(?![\\p{L}\\d]|[/.]\\d)`,
  "iu",
);

export function parseMonth(text: string): string | null {
  const clean = text.trim().toLowerCase();
  if (!wholeDate.test(clean)) return null;
  if (/^(?:19|20)\d\d$/.test(clean)) return clean;
  const year = clean.match(/(?:19|20)\d\d/)?.[0] ?? clean.replace(/.*['’](\d\d)$/, "20$1");
  if (!/^\d{4}$/.test(year)) return null;
  const word = clean.match(/\p{L}+/u)?.[0];
  const number = word
    ? nameOf.findIndex((list) => list.includes(word)) + 1
    : Number(clean.replace(year, "").match(/\d{1,2}/)?.[0]);
  return number >= 1 && number <= 12 ? `${year}-${String(number).padStart(2, "0")}` : null;
}

// "2026-10" becomes "10/2026", the way you type it.
export const writeMonth = (text: string | null) => text?.replace(/^(\d{4})-(\d\d)$/, "$2/$1") ?? "";

export type Period = { start: string | null; end: string | null; rest: string };

// Finds the first period in a line, and returns the line without it. A single
// date is the end, such as the year of a degree.
export function readPeriod(text: string): Period | null {
  const match = text.match(period);
  if (!match?.groups || match.index === undefined) return null;
  const { since, start, end, open } = match.groups;
  const first = parseMonth(start);
  if (!first) return null;
  const rest = `${text.slice(0, match.index)}\t${text.slice(match.index + match[0].length)}`
    .replace(/\(\s*\)|\[\s*\]/g, "")
    .replace(/[\s,|·•–—-]*\t[\s,|·•–—-]*/g, "\t")
    .trim();
  const isStart = Boolean(since || end || open);
  return { start: isStart ? first : null, end: end ? parseMonth(end) : isStart ? null : first, rest };
}
