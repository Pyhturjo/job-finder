import type { CvKind } from "@/lib/cv";
import { type Period, readPeriod } from "@/lib/months";
import { readSkills } from "@/lib/parse/skills";
import { readHeading, type Section } from "./headings";
import type { CvLine } from "./line";

// An entry that was found in the file. The values are the texts of the CV form,
// so you can check and change them before anything is saved.
export type CvDraft = { kind: CvKind; values: Record<string, string>; note?: string };
export type CvImport = {
  drafts: CvDraft[];
  leftOver: string[]; // lines without a place, so that nothing gets lost quietly
};

const degreeWord =
  /\b(?:b\.?\s?sc|m\.?\s?sc|b\.?\s?a|m\.?\s?a|b\.?\s?eng|m\.?\s?eng|b\.?\s?tech|m\.?\s?tech|bba|mba|ph\.?\s?d|h\.?s\.?c|s\.?s\.?c|a[- ]levels?|o[- ]levels?)\b|bachelor|master|diploma|degree|higher secondary|secondary school certificate|abitur|certificate|\bcourse\b|bootcamp|ausbildung (?:zum|zur|als)/i;
const schoolWord =
  /universit|college|school|institut|hochschule|academy|akademie|polytechnic|gymnasium|\b(?:buet|cuet|kuet|ruet|sust|tu|fh|rwth)\b|coursera|udemy|edx/i;
const jobWord =
  /engineer|developer|\bintern\b|internship|student|assistant|manager|analyst|tutor|teacher|trainee|\blead\b|freelance|praktik|entwickler|officer|executive|designer|consultant|volunteer|instructor|programmer|specialist|administrator|tester|founder|member|hilfskraft|aushilfe|mitarbeiter/i;
const companyWord = /\b(?:gmbh|ag|ltd|limited|inc|llc|se|co|corp|corporation|pvt|plc|solutions|technologies|group|bank)\b\.?/i;
const tableHeader = /\b(?:degree|exam(?:ination)?|institut(?:e|ion)|year|result|board|gpa|grade)\b/gi;

const linkPattern =
  /(?:https?:\/\/|www\.)[^\s\t|,;()<>]+|(?<![\w@.])(?:github|gitlab|linkedin|bitbucket)\.com\/[^\s\t|,;()<>]+|(?<![\w@.])[\w-]+(?:\.[\w-]+)*\.(?:github\.io|vercel\.app|netlify\.app)(?:\/[^\s\t|,;()<>]*)?/gi;
const contact =
  /(?:e-?mail|phone|mobile|tel|telefon|cell)?\s*[.:]*\s*(?:[\w.+-]+@[\w-]+(?:\.\w+)+|(?:\+|\b00)\d[\d\s()/-]{7,}|\b01\d{3}[- ]?\d{6}\b)/gi;

const languageNames =
  "english|englisch|german|deutsch|bengali|bangla|bengalisch|hindi|urdu|arabic|arabisch|french|französisch|spanish|spanisch|italian|italienisch|portuguese|portugiesisch|russian|russisch|chinese|chinesisch|mandarin|japanese|japanisch|korean|koreanisch|turkish|türkisch|polish|polnisch|dutch|niederländisch|persian|farsi|tamil|telugu|punjabi|nepali|ukrainian|ukrainisch|vietnamese|indonesian|swedish|schwedisch|greek|griechisch|romanian|czech";
const languagePattern = new RegExp(`(?<!\\p{L})(${languageNames})(?!\\p{L})`, "giu");

const unique = (names: string[]) => [...new Map(names.map((name) => [name.toLowerCase(), name])).values()];

// Takes the links out of a text. Only https links are kept as links.
function takeLinks(text: string): { rest: string; links: string[] } {
  const links: string[] = [];
  const rest = text.replace(linkPattern, (match) => {
    const link = match.replace(/[.:]+$/, "");
    if (link.startsWith("http://")) return match; // stays in the text
    links.push(link.startsWith("https://") ? link : `https://${link}`);
    return "";
  });
  const clean = rest
    .replace(/\(\s*\)|\[\s*\]/g, "")
    .replace(/(?:^|(?<=\s|\|))(?:links?|github|gitlab|repo(?:sitory)?|source code|code|demo|live(?: demo)?|website|url)\s*:?\s*(?=$|\t|\|)/gi, "");
  return { rest: links.length > 0 ? clean : rest, links };
}

// Splits at commas and similar signs, but not inside "Python (Django, Flask)".
export function splitNames(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let part = "";
  for (const letter of text) {
    if (letter === "(") depth += 1;
    if (letter === ")") depth = Math.max(0, depth - 1);
    if (depth === 0 && /[,;|•·\t]/.test(letter)) {
      parts.push(part);
      part = "";
    } else {
      // A comma inside brackets would split the skill when it is saved.
      part += depth > 0 && /[,;]/.test(letter) ? " /" : letter;
    }
  }
  return [...parts, part].map((name) => name.trim().replace(/\.$/, "")).filter(Boolean);
}

// Puts a line that was too long for the page back together.
function joinWrapped(lines: CvLine[]): CvLine[] {
  const joined: CvLine[] = [];
  for (const line of lines) {
    const before = joined.at(-1);
    const isNext =
      before !== undefined &&
      !line.isBullet &&
      !line.gapBefore &&
      !line.text.includes("\t") &&
      readHeading(line.text) === null &&
      // Under a bullet, the next row starts where the text starts, after the sign.
      ((before.isBullet && line.indent > before.indent + 3) ||
        // The first word did not fit into the line before.
        (before.text.length > 40 && !/[.:\t]/.test(before.text.at(-1) + (before.text.match(/\t/)?.[0] ?? "")) &&
          line.text.split(" ")[0].length + 1 > before.room) ||
        (/^[\p{Ll}(&]/u.test(line.text) && !/[.:]$/.test(before.text) && before.text.length > 40) ||
        (before.text.length > 60 && /(?:,|\band|\bund|\bwith|\bthe|\bof|\bfor|\busing|-)$/i.test(before.text)));
    if (isNext) joined[joined.length - 1] = { ...before, text: `${before.text} ${line.text}`, room: line.room };
    else joined.push({ ...line });
  }
  return joined;
}

const techLine =
  /^(?:tech(?:nolog(?:y|ies))?(?: stack)?(?: used)?|tools?(?: used)?|stack|skills?(?: used)?|built with|languages? used|technologien|tech-stack)\s*[:–-]\s*(.+)$/i;
const isLongText = (text: string) =>
  text.split("\t").some((part) => part.length > 90) ||
  (/\S+(?:\s+\S+){3,}\.$/.test(text) && !/(?:ltd|inc|co|corp)\.$/i.test(text));
const numbered = /^\d{1,2}[.)]\s+(?=\p{L})/u;

type Block = { head: string[]; details: string[]; skills: string[]; links: string[]; start: string; end: string; hasDate: boolean };
const newBlock = (): Block => ({
  head: [], details: [], skills: [], links: [], start: "", end: "", hasDate: false,
});

type Row = { text: string; links: string[]; tech?: string; period: Period | null; isHead: boolean; gapBefore: boolean };

// Finds out what each line is: the head of an entry (title, company, dates) or
// its text.
function toRows(lines: CvLine[], kind: CvKind): Row[] {
  const joined = joinWrapped(lines);
  const hasBullets = joined.some((line) => line.isBullet);
  const isOnlyBullets = joined.every((line) => line.isBullet);
  const left = Math.min(...joined.map((line) => line.indent));

  return joined.flatMap((line): Row[] => {
    const { rest, links } = takeLinks(line.text);
    const text = rest.trim();
    // Some files draw the bullets as pictures. Then the empty space shows them.
    const isBullet = line.isBullet || (!hasBullets && line.indent > left + 8);
    const isLong = isLongText(text);
    const tech = text.match(techLine)?.[1];
    // In a list such as "• Library app – 2024" every bullet is its own entry.
    const canHaveDate = !tech && !isLong && (!isBullet || isOnlyBullets || kind !== "experience");
    const period = canHaveDate ? readPeriod(text) : null;
    const isHead = Boolean(text) && !tech && !isLong && (!isBullet || period !== null);
    const row = { text, links, tech, period, isHead, gapBefore: line.gapBefore };

    // "Library app: a web app to lend books" is a name and its text.
    const named = kind === "project" && !isHead && !tech && (isOnlyBullets || !isBullet)
      ? text.match(/^(\p{Lu}[^:.]{1,70}?)(?::|\s[–—-])\s+(.+)$/u)
      : null;
    if (!named) return [row];
    return [
      { ...row, text: named[1], links: [], isHead: true, gapBefore: true },
      { ...row, text: named[2], gapBefore: false },
    ];
  });
}

// Cuts a part of the CV into its entries.
function toBlocks(lines: CvLine[], kind: CvKind): Block[] {
  const rows = toRows(lines, kind);
  const hasBullets = lines.some((line) => line.isBullet);
  // How many lines stand above the date in the first entry.
  const dateRow = rows.findIndex((row) => row.period);
  const blocks: Block[] = [];
  let block = newBlock();

  const startsNew = (row: Row, index: number): boolean => {
    if (!row.isHead) return false;
    const hasText = block.details.length + block.skills.length > 0;
    if (numbered.test(row.text)) return true;
    if (hasText && (row.gapBefore || row.period || hasBullets || kind === "project")) return true;
    if (!block.hasDate) return row.gapBefore && kind === "project" && block.head.length > 0;
    return (
      row.gapBefore ||
      row.period !== null ||
      // The date of the next entry comes as far below as in the first one.
      (dateRow > 0 && block.head.length > dateRow && Boolean(rows[index + dateRow]?.period)) ||
      (kind === "education" && degreeWord.test(row.text) && block.head.some((text) => degreeWord.test(text)))
    );
  };

  for (const [index, row] of rows.entries()) {
    if (startsNew(row, index)) {
      blocks.push(block);
      block = newBlock();
    }
    block.links.push(...row.links);
    if (row.tech) {
      block.skills.push(...splitNames(row.tech.replace(/\s+(?:and|und)\s+/g, ", ")));
    } else if (row.isHead && row.period) {
      block.start = row.period.start ?? "";
      block.end = row.period.end ?? "";
      block.hasDate = true;
      if (row.period.rest) block.head.push(row.period.rest.replace(numbered, ""));
    } else if (row.isHead) {
      block.head.push(row.text.replace(numbered, ""));
    } else if (row.text) {
      block.details.push(row.text.replaceAll("\t", " "));
    }
  }
  return [...blocks, block];
}

function splitHead(head: string[]): string[] {
  return head
    .flatMap((line) => line.split(/\t|\s+\|\s+|\s+[–—·•]\s+|\s+-\s+|\s*\|\s*/))
    .map((part) => part.replace(/^[\s,|:–—-]+|[\s,|:–—-]+$/g, "").trim())
    .filter((part) => part && !/^\d{1,2}[.)]?$/.test(part));
}

const pick = (parts: string[], test: (part: string) => boolean): string | undefined => {
  const index = parts.findIndex(test);
  return index < 0 ? undefined : parts.splice(index, 1)[0];
};

function readBlock(block: Block, kind: "education" | "project" | "experience"): CvDraft | null {
  let parts = splitHead(block.head);
  let title: string | undefined;
  let organisation: string | undefined;

  if (kind === "education") {
    parts = parts.flatMap((part) => part.split(/,\s+(?=(?:c?gpa|(?:final |overall )?grade|(?:abschluss)?note)\b)/i));
    // "B.Sc. in Physics, Sample University" has both in one piece.
    parts = parts.flatMap((part) => {
      const pieces = part.split(/,\s+/);
      const from = pieces.findIndex((piece) => schoolWord.test(piece) && !degreeWord.test(piece));
      return from > 0 && degreeWord.test(pieces[0])
        ? [pieces.slice(0, from).join(", "), pieces.slice(from).join(", ")]
        : [part];
    });
    title = pick(parts, (part) => degreeWord.test(part));
    organisation = pick(parts, (part) => schoolWord.test(part));
    title ??= parts.shift();
    organisation ??= pick(parts, (part) => !/\d/.test(part));
  } else if (kind === "experience") {
    parts = parts.flatMap((part) => part.split(/\s+(?:at|@|bei)\s+(?=\p{Lu})/u));
    if (parts.length === 1 && parts[0].includes(", ")) {
      const [first, ...others] = parts[0].split(", ");
      parts = [first, others.join(", ")];
    }
    title = pick(parts, (part) => jobWord.test(part) && !companyWord.test(part)) ?? parts.shift();
    organisation = pick(parts, (part) => companyWord.test(part)) ?? parts.shift();
  } else {
    title = parts.shift();
    const tech = pick(parts, (part) => {
      const names = splitNames(part);
      return names.filter((name) => readSkills(name).length > 0).length >= Math.max(1, names.length / 2);
    });
    if (tech) block.skills.push(...splitNames(tech));
  }
  if (!title && block.details.length + block.links.length + block.skills.length === 0) return null;

  // The city belongs to the company or school.
  if (organisation && kind !== "project") {
    const place = pick(parts, (part) => /^\p{Lu}[^\d:.]{1,40}$/u.test(part));
    if (place) organisation = `${organisation}, ${place}`;
  }
  // What is left, such as a grade, stays visible as a detail.
  const details = [...parts, ...block.details];
  const skills = kind === "education" ? [] : unique([...block.skills, ...findMore(block, details)]);
  return {
    kind,
    values: {
      title: (title ?? "").slice(0, 200),
      organisation: (organisation ?? "").slice(0, 200),
      startMonth: block.start,
      endMonth: block.end,
      details: details.join("\n"),
      skills: skills.join(", "),
      links: unique(block.links).join("\n"),
    },
  };
}

// Skills that the text of the entry names, if the list does not have them yet.
function findMore(block: Block, details: string[]): string[] {
  const listed = new Set(block.skills.flatMap((name) => [name, ...readSkills(name)]).map((name) => name.toLowerCase()));
  return readSkills([...block.head, ...details].join("\n")).filter((name) => !listed.has(name.toLowerCase()));
}

function readLanguages(lines: CvLine[]): { drafts: CvDraft[]; rest: string[] } {
  const drafts: CvDraft[] = [];
  const rest: string[] = [];
  for (const { text } of lines) {
    const found = [...text.matchAll(languagePattern)];
    if (found.length === 0) {
      // "Native speaker" alone belongs to the language above.
      const last = drafts.at(-1);
      if (last && !last.values.level && text.length < 40) Object.assign(last, readLevel(last, text));
      else rest.push(text);
      continue;
    }
    found.forEach((match, index) => {
      const about = text.slice(match.index + match[0].length, found[index + 1]?.index);
      const title = match[0][0].toUpperCase() + match[0].slice(1).toLowerCase();
      if (drafts.some((draft) => draft.values.title === title)) return;
      // "Fluent in English" has the level before the language.
      const before = index === 0 ? text.slice(0, match.index) : "";
      const draft: CvDraft = { kind: "language", values: { title, level: "" } };
      drafts.push(readLevel(draft, `${before} ${about}`));
    });
  }
  return { drafts, rest };
}

// Only a clear level is used. "Fluent" can mean B2 or C2, so you choose then.
function readLevel(draft: CvDraft, text: string): CvDraft {
  const cefr = text.match(/\b([ABC][12])\b/i)?.[1].toUpperCase();
  const isNative = /native|mother tongue|muttersprach/i.test(text) && !/near[- ]native/i.test(text);
  const level = cefr ?? (isNative ? "native" : "");
  const words = text.replace(/[\s\t:()|,;•–—-]+/g, " ").trim();
  return {
    ...draft,
    values: { ...draft.values, level },
    note: level ? undefined : words ? `Your CV says “${words}”. Choose the level that fits.` : "Your CV gives no level.",
  };
}

function readSkillGroups(lines: CvLine[]): { drafts: CvDraft[]; languages: CvLine[] } {
  const groups: { title: string; names: string[] }[] = [];
  const languages: CvLine[] = [];
  for (const line of joinWrapped(lines)) {
    const group = line.text.match(/^([^:,\t]{2,50}?)\s*(?::|\t)\s*(.+)$/);
    const title = group?.[1].trim();
    const names = splitNames(group ? group[2] : line.text);
    const spoken = names.filter((name) => name.search(languagePattern) >= 0);
    if (spoken.length > 0 && spoken.length >= names.length / 2) {
      languages.push(line);
      continue;
    }
    if (title && group?.[0].includes(":")) groups.push({ title, names });
    else {
      const all = group && !group[0].includes(":") ? splitNames(line.text) : names;
      const plain = groups.find((other) => other.title === "Skills");
      // The rest of a long list stands in the next line.
      const last = groups.at(-1);
      if (last && !line.isBullet && !line.gapBefore && last.title !== "Skills" && line.text.includes(",")) last.names.push(...all);
      else if (plain) plain.names.push(...all);
      else groups.push({ title: "Skills", names: all });
    }
  }
  return {
    languages,
    drafts: groups.map(({ title, names }) => ({
      kind: "skill", values: { title, skills: unique(names).join(", ") },
    })),
  };
}

// Sorts the lines of a CV into the parts of the CV page. This uses fixed rules
// and no AI, so unusual CVs need more corrections.
export function findEntries(lines: CvLine[]): CvImport {
  const sections: { section: Section; lines: CvLine[] }[] = [{ section: "private", lines: [] }];
  for (const original of lines) {
    // Your email and phone number have no place on the CV page.
    const line = { ...original, text: original.text.replace(contact, "").trim() };
    if (!line.text) continue;
    const canBeHeading = !line.isBullet || line.text === line.text.toUpperCase() || line.text.endsWith(":");
    const section = canBeHeading ? readHeading(line.text) : null;
    // "Languages: English, German" is a heading and its text in one line.
    const inline = line.text.match(/^([^:\t]{3,40}):\s*(.+)$/);
    const inlineSection = !section && inline ? readHeading(inline[1]) : null;
    const open = sections[sections.length - 1];
    if (section) {
      sections.push({ section, lines: [] });
    } else if (inline && inlineSection && open.section !== "skill" && !["project", "experience", "education"].includes(open.section)) {
      sections.push({ section: inlineSection, lines: [{ ...line, text: inline[2] }] });
    } else {
      open.lines.push(line);
    }
  }

  const drafts: CvDraft[] = [];
  const leftOver: string[] = [];
  const spoken: CvLine[] = [];

  for (const [index, { section, lines: part }] of sections.entries()) {
    if (section === "summary") {
      const text = part.map((line) => line.text.replaceAll("\t", " ")).join(" ");
      if (text && !drafts.some((draft) => draft.kind === "summary")) {
        drafts.push({ kind: "summary", values: { details: text } });
      }
    } else if (section === "skill") {
      const found = readSkillGroups(part);
      drafts.push(...found.drafts);
      spoken.push(...found.languages);
    } else if (section === "language") {
      spoken.push(...part);
    } else if (section === "course") {
      for (const line of joinWrapped(part)) {
        const { rest, links } = takeLinks(line.text);
        const period = readPeriod(rest);
        const [title, organisation = "", ...others] = splitHead([period?.rest ?? rest]);
        if (!title) continue;
        drafts.push({
          kind: "education",
          values: {
            title, organisation, startMonth: period?.start ?? "", endMonth: period?.end ?? "",
            details: others.join("\n"), links: links.join("\n"),
          },
        });
      }
    } else if (section === "private") {
      // The top of the page: name, address, phone. A long text there is "About me".
      const text = index === 0 ? joinWrapped(part).filter((line) => isLongText(line.text)) : [];
      if (text.length > 0) drafts.push({ kind: "summary", values: { details: text.map((line) => line.text).join(" ") } });
    } else if (section === "other") {
      leftOver.push(...part.map((line) => line.text.replaceAll("\t", " ")));
    } else {
      const rows = part.filter(({ text }) => !(text.includes("\t") && (text.match(tableHeader)?.length ?? 0) >= 2 && !/\d/.test(text)));
      for (const block of toBlocks(rows, section)) {
        const draft = readBlock(block, section);
        if (draft) drafts.push(draft);
      }
    }
  }

  const languages = readLanguages(spoken);
  // A real text under "Summary" is better than a guess from the top of the page.
  const summaries = drafts.filter((draft) => draft.kind === "summary");
  return {
    drafts: [...drafts.filter((draft) => draft.kind !== "summary" || draft === summaries.at(-1)), ...languages.drafts],
    leftOver: [...leftOver, ...languages.rest],
  };
}
