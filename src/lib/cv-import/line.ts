// One line of a CV. All file types are turned into these lines first.
export type CvLine = {
  text: string; // a tab stands for a big empty space, such as before a date
  isBullet: boolean;
  gapBefore: boolean; // there is an empty line above
  indent: number; // how far the text is from the left. 0 means we don't know.
  room: number; // how many more letters fit into the line. Infinity means we don't know.
};

// Some PDF files have one sign for two letters.
const joinedLetters: Record<string, string> = { "ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl" };
const bullet = /^\s*(?:[•●▪■◦○‣➢➤✓✔❖✦◆♦»·∙\uF000-\uF0FF*]|[-–—]\s|o\s(?=\p{Lu}))\s*/u;

// Returns null for a line without text.
export function toLine(
  raw: string,
  { gapBefore = false, indent = 0, room = Infinity, isListItem = false } = {},
): CvLine | null {
  const text = raw
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/[ﬀ-ﬄ]/g, (sign) => joinedLetters[sign]);
  const isBullet = isListItem || bullet.test(text);
  const clean = text
    .replace(bullet, "")
    .replace(/\s*\t\s*|\s{4,}/g, "\t")
    .replace(/ {2,}/g, " ")
    .trim();
  return clean ? { text: clean, isBullet, gapBefore, indent, room } : null;
}

export function textToLines(text: string): CvLine[] {
  let gap = false;
  const lines: CvLine[] = [];
  for (const raw of text.split(/\r\n|\r|\n/)) {
    const line = toLine(raw, { gapBefore: gap });
    gap = line === null;
    if (line) lines.push(line);
  }
  return lines;
}
