import type { CvKind } from "./cv";
import { findSpelling, readSkills } from "./parse/skills";

// Makes a CV for one job out of your master CV. Nothing here writes new text:
// it only chooses, sorts and uses the post's spelling of a skill you have.

export type DocumentLanguage = "en" | "de";
export type Item = {
  id: number; kind: CvKind; title: string; organisation: string | null;
  startMonth: string | null; endMonth: string | null;
  details: string[]; skills: string[]; links: string[]; level: string | null;
};
export type Entry = {
  itemId: number; title: string; organisation: string | null;
  startMonth: string | null; endMonth: string | null; details: string[]; links: string[];
};
export type CvContent = {
  summary: string;
  education: Entry[];
  projects: Entry[];
  experience: Entry[];
  skills: { itemId: number; title: string; skills: string[] }[];
  languages: { itemId: number; title: string; level: string }[];
};
// What you decided. "hidden" names entries ("item-12") and points (their text)
// that you left out. "texts" holds your wording, with the original as its key.
export type CvChoices = { accepted: string[]; hidden: string[]; texts: Record<string, string> };

export type JobForCv = { skills: string[]; niceSkills: string[]; descriptionText: string; title: string };
export type Change = {
  id: string;
  title: string;
  reason: string;
  before: string;
  after: string;
  apply: (content: CvContent) => CvContent;
};

const MAX_PROJECTS = 3;
const MAX_POINTS = 4;

// Newest first. Something without an end is still going on.
function byDate(a: Entry, b: Entry): number {
  const end = (entry: Entry) => entry.endMonth ?? (entry.startMonth ? "9999" : "");
  return end(b).localeCompare(end(a)) || (b.startMonth ?? "").localeCompare(a.startMonth ?? "");
}

// The whole master CV, before any change.
export function toContent(items: Item[]): CvContent {
  const entries = (kind: CvKind): Entry[] =>
    items
      .filter((item) => item.kind === kind)
      .map(({ id, title, organisation, startMonth, endMonth, details, links }) => ({
        itemId: id, title, organisation, startMonth, endMonth, details, links,
      }));
  return {
    summary: items.find((item) => item.kind === "summary")?.details.join(" ") ?? "",
    education: entries("education").sort(byDate),
    projects: entries("project"),
    experience: entries("experience").sort(byDate),
    skills: items
      .filter((item) => item.kind === "skill")
      .map(({ id, title, skills }) => ({ itemId: id, title, skills })),
    languages: items
      .filter((item) => item.kind === "language")
      .map(({ id, title, level }) => ({ itemId: id, title, level: level ?? "" })),
  };
}

const skillsIn = (name: string) => [name, ...readSkills(name)];
const list = (names: string[]) => names.join(", ");

// The changes that would help for this job. You say yes or no to each one.
export function suggestChanges(items: Item[], job: JobForCv): Change[] {
  const content = toContent(items);
  const nice = new Set(job.niceSkills);
  const wanted = new Set(job.skills);
  const isWanted = (name: string) => skillsIn(name).some((skill) => wanted.has(skill));
  const worth = (text: string) =>
    readSkills(text).reduce((sum, skill) => sum + (wanted.has(skill) ? (nice.has(skill) ? 1 : 2) : 0), 0);
  const itemOf = (id: number) => items.find((item) => item.id === id)!;
  const relevance = new Map(
    content.projects.map(({ itemId }) => {
      const { title, details, skills } = itemOf(itemId);
      return [itemId, worth([title, ...details, ...skills].join("\n"))];
    }),
  );
  const changes: Change[] = [];

  // 1. Projects: the best ones first, and not more than three.
  const ranked = [...content.projects].sort(
    (a, b) => relevance.get(b.itemId)! - relevance.get(a.itemId)!,
  );
  const names = (entries: Entry[]) => list(entries.map((entry) => entry.title));
  const kept = ranked.slice(0, MAX_PROJECTS);
  if (names(ranked) !== names(content.projects)) {
    const place = new Map(ranked.map((entry, index) => [entry.itemId, index]));
    changes.push({
      id: "order-projects",
      title: "Put the best projects first",
      reason: "They show more of the skills that this post asks for.",
      before: names(content.projects),
      after: names(ranked),
      apply: (cv) => ({
        ...cv,
        projects: [...cv.projects].sort((a, b) => place.get(a.itemId)! - place.get(b.itemId)!),
      }),
    });
  }
  for (const entry of ranked.slice(MAX_PROJECTS)) {
    changes.push({
      id: `hide-${entry.itemId}`,
      title: `Leave out “${entry.title}”`,
      reason: `Your other projects fit this job better: ${names(kept)}.`,
      before: entry.title,
      after: "Not in this CV. It stays in My CV.",
      apply: (cv) => ({ ...cv, projects: cv.projects.filter((other) => other.itemId !== entry.itemId) }),
    });
  }

  // 2. The points of each project and job: the best ones first, and not more than four.
  for (const part of ["projects", "experience"] as const) {
    for (const entry of content[part]) {
      const best = entry.details
        .map((text, index) => ({ text, index, worth: worth(text) }))
        .sort((a, b) => b.worth - a.worth || a.index - b.index)
        .slice(0, MAX_POINTS)
        .map((point) => point.text);
      if (best.join("\n") === entry.details.join("\n")) continue;
      const isCut = entry.details.length > MAX_POINTS;
      changes.push({
        id: `points-${entry.itemId}`,
        title: isCut ? `Show the ${MAX_POINTS} best points of “${entry.title}”` : `Sort the points of “${entry.title}”`,
        reason: "The points about this job's skills come first.",
        before: entry.details.join("\n"),
        after: best.join("\n"),
        apply: (cv) => ({
          ...cv,
          [part]: cv[part].map((other) =>
            other.itemId === entry.itemId ? { ...other, details: best } : other,
          ),
        }),
      });
    }
  }

  // 3. A skill that a project shows, but that is missing in the skills list.
  const listed = new Set(content.skills.flatMap((group) => group.skills.flatMap(skillsIn)));
  const group = content.skills[0];
  for (const skill of job.skills.filter((name) => !listed.has(name))) {
    const source = items.find(
      (item) =>
        (item.kind === "project" || item.kind === "experience") &&
        readSkills([item.title, ...item.details, ...item.skills].join("\n")).includes(skill),
    );
    if (!source || !group) continue;
    changes.push({
      id: `list-${skill}`,
      title: `Add ${skill} to your skills list`,
      reason: `The post asks for it, and “${source.title}” in your CV shows it.`,
      before: list(group.skills),
      after: list([...group.skills, skill]),
      apply: (cv) => ({
        ...cv,
        skills: cv.skills.map((other) =>
          other.itemId === group.itemId ? { ...other, skills: [...other.skills, skill] } : other,
        ),
      }),
    });
  }

  // 4. This job's skills first.
  const sortSkills = (groups: CvContent["skills"]) =>
    groups
      .map((other) => ({
        ...other,
        skills: [...other.skills].sort((a, b) => Number(isWanted(b)) - Number(isWanted(a))),
      }))
      .sort((a, b) => b.skills.filter(isWanted).length - a.skills.filter(isWanted).length);
  const show = (groups: CvContent["skills"]) =>
    groups.map((other) => `${other.title}: ${list(other.skills)}`).join("\n");
  if (show(sortSkills(content.skills)) !== show(content.skills)) {
    changes.push({
      id: "order-skills",
      title: "Put this job's skills first in your skills list",
      reason: "The reader sees them at once.",
      before: show(content.skills),
      after: show(sortSkills(content.skills)),
      apply: (cv) => ({ ...cv, skills: sortSkills(cv.skills) }),
    });
  }

  // 5. The same word as in the post, because some companies search for it.
  const post = `${job.title}\n${job.descriptionText}`;
  const written = new Set(content.skills.flatMap((other) => other.skills));
  for (const skill of job.skills) {
    const theirs = findSpelling(skill, post);
    const mine = [...written].find((name) => findSpelling(skill, name) === name);
    if (!theirs || !mine || post.includes(mine) || theirs.toLowerCase() === mine.toLowerCase()) continue;
    changes.push({
      id: `spelling-${skill}`,
      title: `Write “${theirs}” like the post`,
      reason: `Your CV says “${mine}”. It is the same skill.`,
      before: mine,
      after: theirs,
      apply: (cv) => ({
        ...cv,
        skills: cv.skills.map((other) => ({
          ...other,
          skills: other.skills.map((name) => (name === mine ? theirs : name)),
        })),
      }),
    });
  }

  // A suggestion that breaks a rule is thrown away.
  return changes.filter((change) => findProblems(change.apply(content), items).length === 0);
}

// Puts your wording in. The dates, levels and skills can't be changed this way.
function withTexts(content: CvContent, texts: CvChoices["texts"]): CvContent {
  const text = (original: string) => texts[original]?.trim() || original;
  const entry = (other: Entry): Entry => ({
    ...other,
    title: text(other.title),
    organisation: other.organisation && text(other.organisation),
    details: other.details.map(text),
  });
  return {
    summary: text(content.summary),
    education: content.education.map(entry),
    projects: content.projects.map(entry),
    experience: content.experience.map(entry),
    skills: content.skills.map((group) => ({ ...group, title: text(group.title) })),
    languages: content.languages.map((language) => ({ ...language, title: text(language.title) })),
  };
}

export const itemKey = (id: number) => `item-${id}`;

function withoutHidden(content: CvContent, hidden: string[]): CvContent {
  const keys = new Set(hidden);
  const keep = <T extends { itemId: number }>(list: T[]) =>
    list.filter(({ itemId }) => !keys.has(itemKey(itemId)));
  const entries = (list: Entry[]) =>
    keep(list).map((entry) => ({ ...entry, details: entry.details.filter((text) => !keys.has(text)) }));
  return {
    summary: keys.has(content.summary) ? "" : content.summary,
    education: entries(content.education),
    projects: entries(content.projects),
    experience: entries(content.experience),
    skills: keep(content.skills),
    languages: keep(content.languages),
  };
}

// The master CV with the changes you accepted, still in your own words.
export function applyChanges(items: Item[], changes: Change[], accepted: string[]): CvContent {
  return changes
    .filter((change) => accepted.includes(change.id))
    .reduce((content, change) => change.apply(content), toContent(items));
}

export function makeCv(items: Item[], changes: Change[], choices: CvChoices): CvContent {
  const content = applyChanges(items, changes, choices.accepted);
  return withTexts(withoutHidden(content, choices.hidden), choices.texts);
}

// What to leave out first when the CV is longer than one page: points that say
// nothing about the job's skills, then whole projects.
export function findCuts(content: CvContent, job: Pick<JobForCv, "skills">): { key: string; label: string }[] {
  const wanted = new Set(job.skills);
  const isUseful = (text: string) => readSkills(text).some((skill) => wanted.has(skill));
  // Reversed: the last projects go first, and your education goes last.
  const points = [...content.education, ...content.experience, ...content.projects]
    .reverse()
    .flatMap((entry) =>
      entry.details.slice(1).filter((text) => !isUseful(text)).map((text) => ({ key: text, label: text })),
    );
  const projects = content.projects
    .slice(1)
    .reverse()
    .map((entry) => ({ key: itemKey(entry.itemId), label: `The project “${entry.title}”` }));
  return [...points, ...projects].slice(0, 5);
}

// Every text in this CV that you can word differently. Job titles and names
// have to stay as they are, so only the German CV may translate them.
export function editableTexts(content: CvContent, language: DocumentLanguage): string[] {
  if (language === "de") return textsOf(content);
  const entries = [...content.education, ...content.projects, ...content.experience];
  return [...new Set([content.summary, ...entries.flatMap((entry) => entry.details)])].filter(Boolean);
}

function textsOf(content: CvContent): string[] {
  const entries = [...content.education, ...content.projects, ...content.experience];
  return [
    ...new Set([
      content.summary,
      ...entries.flatMap((entry) => [entry.title, entry.organisation ?? "", ...entry.details]),
      ...content.skills.map((group) => group.title),
      ...content.languages.map((language) => language.title),
    ]),
  ].filter(Boolean);
}

// --- The checks -----------------------------------------------------------

// "3.45" in English is "3,45" in German, so only the digits count.
const numbersIn = (text: string) =>
  (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((number) => number.replace(/[.,]/g, ""));
const strongLevel =
  /(?<!\p{L})(?:native|fluent\p{L}*|proficient|mother\s+tongue|muttersprach\p{L}*|fließend\p{L}*|verhandlungssicher\p{L}*|[ABC][12])(?![\p{L}\p{N}])/giu;
export const cvSkills = (items: Item[]) =>
  new Set(
    items.flatMap((item) => [
      ...item.skills,
      ...readSkills([item.title, ...item.details, ...item.skills].join("\n")),
    ]),
  );

// What a new wording says that the original does not.
export function checkWording(original: string, wording: string, items: Item[]): string[] {
  const problems: string[] = [];
  const known = numbersIn(original);
  // The "1" of "C1" is no number. Levels have their own check below.
  for (const number of wording.replace(strongLevel, "").match(/\d+(?:[.,]\d+)*/g) ?? []) {
    if (!known.includes(number.replace(/[.,]/g, ""))) problems.push(`The number ${number} is not in your CV text.`);
  }
  const mine = cvSkills(items);
  for (const skill of readSkills(wording)) {
    if (!mine.has(skill)) problems.push(`${skill} is not in My CV. Add it there first, if it is true.`);
  }
  if ((wording.match(strongLevel)?.length ?? 0) > (original.match(strongLevel)?.length ?? 0)) {
    problems.push("A language level can't be added here. Change it in My CV.");
  }
  return problems;
}

// Wordings for texts that are not in the CV any more are never used, so they
// need no check.
export function checkTexts(texts: CvChoices["texts"], items: Item[]): Record<string, string[]> {
  const problems = textsOf(toContent(items)).map(
    (original) => [original, checkWording(original, texts[original] ?? "", items)] as const,
  );
  return Object.fromEntries(problems.filter(([, found]) => found.length > 0));
}

// Compares a finished CV with the master CV: every entry must come from it, with
// the same dates and language levels, and with no skill that is not there.
export function findProblems(content: CvContent, items: Item[]): string[] {
  const problems: string[] = [];
  const byId = new Map(items.map((item) => [item.id, item]));
  for (const entry of [...content.education, ...content.projects, ...content.experience]) {
    const item = byId.get(entry.itemId);
    if (!item) problems.push(`“${entry.title}” is not in My CV.`);
    else if (item.startMonth !== entry.startMonth || item.endMonth !== entry.endMonth) {
      problems.push(`The dates of “${entry.title}” are different from My CV.`);
    }
  }
  const mine = cvSkills(items);
  for (const skill of content.skills.flatMap((group) => group.skills)) {
    if (!mine.has(skill) && !readSkills(skill).some((name) => mine.has(name))) {
      problems.push(`${skill} is not in My CV.`);
    }
  }
  for (const language of content.languages) {
    if (byId.get(language.itemId)?.level !== language.level) {
      problems.push(`The level of “${language.title}” is different from My CV.`);
    }
  }
  return problems;
}

// --- What the reader sees -------------------------------------------------

const allText = (content: CvContent) =>
  [...textsOf(content), ...content.skills.flatMap((group) => group.skills)].join("\n");

// The job's skills that this CV names with the post's own word.
export function shownSkills(content: CvContent, job: JobForCv): string[] {
  const text = allText(content).toLowerCase();
  const names = new Set(readSkills(allText(content)));
  const post = `${job.title}\n${job.descriptionText}`;
  return job.skills.filter((skill) => {
    const theirs = findSpelling(skill, post);
    return names.has(skill) && (!theirs || text.includes(theirs.toLowerCase()));
  });
}
export const countShown = (content: CvContent, job: JobForCv) => shownSkills(content, job).length;

// Empty times of more than three months between your entries.
export function findGaps(content: CvContent, today: string): { from: string; to: string }[] {
  const number = (month: string, yearOnly: number) => {
    const [year, part] = month.split("-");
    return Number(year) * 12 + (part ? Number(part) - 1 : yearOnly);
  };
  // With only a year, the longest possible time counts, so nothing is a false alarm.
  const times = [...content.education, ...content.experience, ...content.projects]
    .filter((entry) => entry.startMonth)
    .map((entry) => ({
      start: number(entry.startMonth!, 0),
      end: number(entry.endMonth ?? today, 11),
    }))
    .sort((a, b) => a.start - b.start);
  const write = (month: number) =>
    `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;

  const gaps: { from: string; to: string }[] = [];
  let end = times[0]?.end ?? 0;
  for (const time of times) {
    if (time.start - end > 4) gaps.push({ from: write(end), to: write(time.start) });
    end = Math.max(end, time.end);
  }
  if (times.length > 0 && number(today, 0) - end > 3) gaps.push({ from: write(end), to: today });
  return gaps;
}
