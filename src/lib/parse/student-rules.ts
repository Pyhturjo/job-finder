const enrolment =
  /immatrikul|eingeschriebene?|enrol+ed\s+(?:as|at|in|student)|(?:currently|be|are)\s+enrol+ed|enrol+ment\s+certificate|(?:certificate|proof)\s+of\s+enrol+ment/i;

// true = the post asks for it, null = the post does not say it.
export function readNeedsEnrolment(text: string): true | null {
  return enrolment.test(text) ? true : null;
}

const numberWords: Record<string, number> = {
  ein: 1, one: 1, zwei: 2, two: 2, drei: 3, three: 3, vier: 4, four: 4,
};
const amount = `(\\d|${Object.keys(numberWords).join("|")})`;

// "ab dem 3. Semester" is about finished semesters, so it must not match.
const semestersLeft = [
  new RegExp(`noch\\s+(?:mind(?:estens|\\.)\\s+)?${amount}\\s+semester`, "i"),
  new RegExp(`mind(?:estens|\\.)\\s+noch\\s+${amount}\\s+semester`, "i"),
  new RegExp(
    `${amount}\\s+(?:or\\s+more\\s+)?semesters?\\s+(?:left|remaining|to\\s+go|before\\s+(?:you\\s+)?graduat|until\\s+(?:you\\s+)?graduat)`,
    "i",
  ),
  new RegExp(`${amount}\\s+remaining\\s+semesters?`, "i"),
  new RegExp(`${amount}\\s+semester\\s+(?:bis\\s+zum|vor\\s+dem)\\s+(?:abschluss|studienende)`, "i"),
];

export function readMinSemestersLeft(text: string): number | null {
  for (const pattern of semestersLeft) {
    const value = text.match(pattern)?.[1]?.toLowerCase();
    if (value) return numberWords[value] ?? Number(value);
  }
  return null;
}
