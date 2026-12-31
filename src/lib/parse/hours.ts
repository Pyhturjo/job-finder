export type WeeklyHours = { min: number | null; max: number | null };

const unknownHours: WeeklyHours = { min: null, max: null };

const number = "(\\d{1,2}(?:[.,]\\d)?)";
const unit = "(?:stunden|std\\.?|hours?|hrs?\\.?|h)";
const atMost =
  "bis\\s+zu|bis\\s+max\\.?|max(?:imal|imum|\\.)?|höchstens|up\\s+to|at\\s+most|no\\s+more\\s+than|nicht\\s+mehr\\s+als";
const atLeast = "mind(?:estens|\\.)|min(?:destens|imum|\\.)|at\\s+least|ab";
const limit = `(?:(${atMost}|${atLeast})\\s*(?:of\\s+|von\\s+)?)?`;
const between = `\\s*${unit}?\\s*(?:-|–|—|bis|to|und|and)\\s*(?:zu\\s+)?(?:(?:${atMost})\\s*)?`;
const amount = `${limit}(?<![\\d.,])${number}(\\+)?(?:${between}${number})?`;
const perWeek =
  "(?:(?:\\s+zeit)?\\s*\\(?(?:\\/|pro|per|a|je|each|in\\s+der|die)\\s*(?:wochen?|wo\\.|week|wk)|\\s*(?:wöchentlich|weekly))(?!\\p{L})";

const patterns = [
  // "15-20 Stunden pro Woche", "max. 20 hours a week"
  new RegExp(`${amount}\\s*-?\\s*${unit}${perWeek}`, "giu"),
  // "20 Wochenstunden", "35-Stunden-Woche"
  new RegExp(`${amount}\\s*(?:wochen(?:arbeits)?stunden|weekly\\s+hours|[-‑]?stunden[-‑]?woche)`, "giu"),
  // "Wochenarbeitszeit: 20 Stunden", "wöchentlich 15-20 Stunden"
  new RegExp(
    `(?:(?:wochenarbeitszeit|wöchentlich\\p{L}*|weekly)[^\\d.;\\n]{0,40}?|(?:pro|per)\\s+(?:woche|week)\\s*:\\s*)${amount}\\s*${unit}(?!\\p{L})`,
    "giu",
  ),
];

// Many posts allow more hours in the semester break. Those are not normal hours.
const semesterBreak =
  "(?:semesterferien|semester\\s+breaks?|vorlesungsfreie\\p{L}*(?:\\s+zeit)?|lecture[\\s-]free(?:\\s+(?:period|time)s?)?|holidays|ferien)";
const breakBefore = new RegExp(`${semesterBreak}[^\\d.,;(\\n]{0,25}$`, "iu");
const breakAfter = new RegExp(
  `^\\s*\\(?(?:(?:in|während|during|the|der|den|your)\\s+)*${semesterBreak}`,
  "iu",
);

// "40 h bei Vollzeit" is the full-time week of the company, not of this job.
const fullTimeAfter = /^\s*\(?(?:bei|in|for|at)\s+(?:vollzeit|full[\s-]?time)/iu;

const atMostOnly = new RegExp(`^(?:${atMost})$`, "iu");
const atLeastOnly = new RegExp(`^(?:${atLeast})$`, "iu");

function toNumber(value: string): number {
  return Number(value.replace(",", "."));
}

function readAmount(match: RegExpMatchArray): WeeklyHours | null {
  const [, limitWord = "", first, plus, second] = match;
  const low = toNumber(first);
  const high = second ? toNumber(second) : low;
  // "2 hours a week for learning" and "80 hours" are not working hours.
  if (low < 5 || high > 48 || low > high) return null;

  const min = Math.floor(low);
  const max = Math.ceil(high);
  if (second) return { min, max };
  if (atMostOnly.test(limitWord)) return { min: null, max };
  if (atLeastOnly.test(limitWord) || plus) return { min, max: null };
  return { min, max };
}

export function readWeeklyHours(text: string): WeeklyHours {
  let min: number | null = null;
  let max: number | null = null;

  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const before = text.slice(0, match.index);
      const after = text.slice(match.index + match[0].length);
      if (breakBefore.test(before.slice(-80)) || breakAfter.test(after)) continue;
      if (fullTimeAfter.test(after)) continue;

      const hours = readAmount(match);
      if (!hours) continue;
      // Several numbers in one post: keep the part they agree on.
      if (hours.min !== null) min = Math.max(min ?? 0, hours.min);
      if (hours.max !== null) max = Math.min(max ?? 99, hours.max);
    }
  }

  // They don't agree, so we don't know.
  if (min !== null && max !== null && min > max) return unknownHours;
  return { min, max };
}
