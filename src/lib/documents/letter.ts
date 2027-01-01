import type { Match } from "../match";
import { readSkills } from "../parse/skills";
import { type CvContent, type DocumentLanguage, type Entry } from "../tailor";
import { type Person, writeDay } from "./words";

export const MAX_WORDS = 250;

const isDegree = /bachelor|master|(?<!\p{L})[BM]\.?\s?(?:Sc|Eng|A|Tech)(?!\p{L})|diplom|studium|degree/iu;

type Input = {
  job: { title: string; companyName: string };
  match: Match;
  // The CV for this job, or the whole master CV when there is none yet.
  content: CvContent;
  // German needs your German wording. Without it, the letter leaves a gap.
  hasGermanTexts: boolean;
  person: Person;
  levels: { german: string | null; english: string | null };
  language: DocumentLanguage;
  month: string; // today, such as "2027-01"
};

// "Working Student (m/w/d)" becomes "Working Student".
const cleanTitle = (title: string) =>
  title.replace(/\s*[([](?:[mwfdx]|div\.?|gn|all genders?)(?:\s*[/|*,]\s*(?:[mwfdx]|div\.?|gn))*[)\]]/gi, "").trim();
const joinNames = (names: string[], and: string) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${and} ${names.at(-1)}`;
// "Built the login" becomes "built the login", but "REST API" stays.
const lowerFirst = (text: string) =>
  /^\p{Lu}\p{Ll}/u.test(text) ? text[0].toLowerCase() + text.slice(1) : text;
const withoutDot = (text: string) => text.replace(/[.;]\s*$/, "");

// Fills a letter with facts from your CV and the post. What only you can know is
// a gap in [brackets].
export function draftLetter(input: Input): string {
  const { job, match, content, hasGermanTexts, person, levels, language, month } = input;
  const title = cleanTitle(job.title);
  const skills = match.score === null ? [] : match.skills.filter((skill) => skill.match === "yes" && !skill.through);
  const wanted = new Set(skills.map((skill) => skill.skill));
  const used = skills.filter((skill) => skill.shownIn.length > 0).map((skill) => skill.skill).slice(0, 5);

  const textOf = (entry: Entry) => [entry.title, ...entry.details].join("\n");
  const score = (entry: Entry) => readSkills(textOf(entry)).filter((skill) => wanted.has(skill)).length;
  const project = [...content.projects].sort((a, b) => score(b) - score(a))[0] ?? content.experience[0];
  const projectSkills = skills
    .filter((skill) => project && skill.shownIn.length > 0 && readSkills(textOf(project)).includes(skill.skill))
    .map((skill) => skill.skill);
  // A degree says more than a short course.
  const study = content.education.find((entry) => isDegree.test(entry.title)) ?? content.education[0];
  const isStudying = study && (study.endMonth ? study.endMonth >= month.slice(0, study.endMonth.length) : Boolean(study.startMonth));
  const school = study?.organisation ? ` (${study.organisation})` : "";
  const inBrackets = projectSkills.length > 0 ? ` (${projectSkills.join(", ")})` : "";

  if (language === "de") {
    const did = project?.details.slice(0, 2).map(withoutDot).join("; ");
    return [
      "Sehr geehrte Damen und Herren,",
      `hiermit bewerbe ich mich auf die Stelle „${title}“ bei ${job.companyName}. [Write one sentence in German: why this company?]`,
      study && (isStudying ? `Zurzeit studiere ich ${study.title}${school}.` : `Mein Studium habe ich abgeschlossen: ${study.title}${school}.`),
      project &&
        `Gut zu Ihrer Stelle passt „${project.title}“${inBrackets}. ${
          hasGermanTexts && did
            ? `Meine Aufgaben dort: ${did}.`
            : "[Write one or two sentences in German: what did you do there?]"
        }`,
      used.length > 0 && `Mit ${joinNames(used, "und")} habe ich bereits gearbeitet.`,
      [
        person.availableFrom && `Ich kann ab dem ${writeDay(person.availableFrom, "de")} anfangen.`,
        `Ich kann bis zu ${person.maxHours} Stunden pro Woche arbeiten.`,
        levels.german && `Mein Deutschniveau ist ${levels.german}.`,
        levels.english && `Mein Englischniveau ist ${levels.english}.`,
      ].filter(Boolean).join(" "),
      "Über eine Einladung zu einem Gespräch freue ich mich.",
      `Mit freundlichen Grüßen\n${person.fullName ?? "[Your name]"}`,
    ].filter(Boolean).join("\n\n");
  }

  const did = project?.details.slice(0, 2).map((text) => lowerFirst(withoutDot(text))).join("; ");
  return [
    "Dear Hiring Team,",
    `I am applying for the position “${title}” at ${job.companyName}. [Write one sentence: why this company?]`,
    study && (isStudying ? `I am currently studying ${study.title}${school}.` : `I have finished my studies: ${study.title}${school}.`),
    project &&
      `One example that fits your position is “${project.title}”${inBrackets}. ${
        did ? `What I did there: ${did}.` : "[Write one sentence: what did you do there?]"
      }`,
    used.length > 0 && `I have already worked with ${joinNames(used, "and")}, which your post asks for.`,
    [
      person.availableFrom && `I can start on ${writeDay(person.availableFrom, "en")}.`,
      `I can work up to ${person.maxHours} hours a week.`,
      levels.german && `My German level is ${levels.german}.`,
      levels.english && `My English level is ${levels.english}.`,
    ].filter(Boolean).join(" "),
    "I would be happy to tell you more in an interview.",
    `Kind regards\n${person.fullName ?? "[Your name]"}`,
  ].filter(Boolean).join("\n\n");
}

export const countWords = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

// What to look at before you send the letter.
export function checkLetter(
  body: string,
  known: { skills: string[]; levels: (string | null)[]; companyName: string },
): string[] {
  const problems: string[] = [];
  const words = countWords(body);
  const gaps = body.match(/\[[^\]]+\]/g)?.length ?? 0;
  if (gaps > 0) problems.push(gaps === 1 ? "One gap in [brackets] is still open." : `${gaps} gaps in [brackets] are still open.`);
  if (words > MAX_WORDS) problems.push(`The letter has ${words} words. Cut it to ${MAX_WORDS} or fewer.`);
  // The names of the job and the company can contain a skill, such as "SAP".
  const ownWords = body.replace(/„[^“]*“|“[^”]*”/g, "").replaceAll(known.companyName, "");
  const foreign = readSkills(ownWords).filter((skill) => !known.skills.includes(skill));
  if (foreign.length > 0) problems.push(`Not in My CV: ${foreign.join(", ")}. Remove it, unless you don't say that you have it.`);
  const levels = new Set(body.match(/(?<![\p{L}\p{N}])[ABC][12](?![\p{L}\p{N}])/gu) ?? []);
  for (const level of levels) {
    if (!known.levels.includes(level)) problems.push(`The level ${level} is not in My CV or Settings.`);
  }
  return problems;
}
