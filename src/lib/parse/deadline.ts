const months: Record<string, number> = {
  januar: 1, january: 1, jan: 1, februar: 2, february: 2, feb: 2, märz: 3, march: 3, mar: 3,
  april: 4, apr: 4, mai: 5, may: 5, juni: 6, june: 6, jun: 6, juli: 7, july: 7, jul: 7,
  august: 8, aug: 8, september: 9, sept: 9, sep: 9, oktober: 10, october: 10, okt: 10, oct: 10,
  november: 11, nov: 11, dezember: 12, december: 12, dez: 12, dec: 12,
};

const intro =
  "(?:bewerbungsfrist|bewerbungsschluss|bewerben?\\s+(?:sie\\s+sich\\s+|dich\\s+)?bis|bewerbung(?:en)?\\s+bis|application\\s+deadline|apply\\s+(?:by|before|until)|deadline|closing\\s+date)[^\\d\\n]{0,30}?";
const month = `(${Object.keys(months).join("|")})\\.?`;

const isoDate = new RegExp(`${intro}(\\d{4})-(\\d{2})-(\\d{2})`, "iu");
const germanDate = new RegExp(`${intro}(\\d{1,2})\\.\\s?(\\d{1,2})\\.\\s?(\\d{4})`, "iu");
const dayFirst = new RegExp(
  `${intro}(\\d{1,2})(?:\\.|st|nd|rd|th)?\\s+(?:of\\s+)?${month}\\s+(\\d{4})`,
  "iu",
);
const monthFirst = new RegExp(
  `${intro}(?<!\\p{L})${month}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`,
  "iu",
);

function makeDate(year: string, monthNumber: number, day: string): Date | null {
  const date = new Date(Date.UTC(Number(year), monthNumber - 1, Number(day)));
  // JavaScript turns 31 February into 3 March. We refuse such dates instead.
  const isReal =
    date.getUTCMonth() === monthNumber - 1 && date.getUTCDate() === Number(day);
  return isReal ? date : null;
}

// Only dates with a year count. "01/02/2027" is skipped because it can mean
// 1 February or 2 January.
export function readDeadline(text: string): Date | null {
  let match = text.match(isoDate);
  if (match) return makeDate(match[1], Number(match[2]), match[3]);

  match = text.match(germanDate);
  if (match) return makeDate(match[3], Number(match[2]), match[1]);

  match = text.match(dayFirst);
  if (match) return makeDate(match[3], months[match[2].toLowerCase()], match[1]);

  match = text.match(monthFirst);
  if (match) return makeDate(match[3], months[match[1].toLowerCase()], match[2]);

  return null;
}
