import { and, desc, eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import { coverLetters, cvItems, cvVersions } from "@/db/schema";
import { draftLetter } from "@/lib/documents/letter";
import { writeLevel } from "@/lib/documents/words";
import { matchJob, readMe } from "@/lib/match";
import {
  checkTexts, countShown, type CvChoices, cvSkills, type DocumentLanguage, editableTexts, findProblems,
  makeCv, suggestChanges, toContent,
} from "@/lib/tailor";
import { countPages, renderCv } from "./cv-pdf";
import type { getJob } from "./jobs";
import { getProfile, type Profile } from "./profile";

type Job = NonNullable<Awaited<ReturnType<typeof getJob>>>["job"];

export const listCvItems = (db: Database) =>
  db.select().from(cvItems).orderBy(cvItems.sortOrder, cvItems.id);

export async function getCvVersion(db: Database, jobId: number, language: DocumentLanguage) {
  const [version] = await db
    .select()
    .from(cvVersions)
    .where(and(eq(cvVersions.jobId, jobId), eq(cvVersions.language, language)));
  return version ?? null;
}

// Your German wording from the last German CV, so you translate each text once.
export async function getGermanTexts(db: Database): Promise<Record<string, string>> {
  const [last] = await db
    .select({ changes: cvVersions.changes })
    .from(cvVersions)
    .where(eq(cvVersions.language, "de"))
    .orderBy(desc(cvVersions.updatedAt))
    .limit(1);
  return last?.changes.texts ?? {};
}

export type SavedCv =
  | { ok: false; problems: Record<string, string[]>; message: string }
  | { ok: true; pages: number };

// Makes the CV again from the master CV, checks it and saves it with its PDF size.
export async function saveCvVersion(
  db: Database,
  { job, language, choices, profile }: {
    job: Job; language: DocumentLanguage; choices: CvChoices; profile: Profile;
  },
): Promise<SavedCv> {
  const items = await listCvItems(db);
  const changes = suggestChanges(items, job);
  const base = toContent(items);
  // Only texts that exist and may change are kept.
  const texts = Object.fromEntries(
    editableTexts(base, language).flatMap((text) => {
      const wording = choices.texts[text]?.trim();
      return wording && wording !== text ? [[text, wording]] : [];
    }),
  );
  const problems = checkTexts(texts, items);
  const content = makeCv(items, changes, { ...choices, texts });
  const broken = findProblems(content, items);
  if (Object.keys(problems).length > 0 || broken.length > 0) {
    return { ok: false, problems, message: broken[0] ?? "Please check the marked texts." };
  }

  const pages = await countPages(await renderCv({ content, person: profile, language }));
  const values = {
    content,
    changes: {
      accepted: choices.accepted.filter((id) => changes.some((change) => change.id === id)),
      hidden: choices.hidden,
      texts,
    },
    keywordBefore: countShown(base, job),
    keywordAfter: countShown(content, job),
    pages,
    updatedAt: new Date(),
  };
  await db
    .insert(cvVersions)
    .values({ jobId: job.id, language, ...values })
    .onConflictDoUpdate({ target: [cvVersions.jobId, cvVersions.language], set: values });
  return { ok: true, pages };
}

export async function getLetter(db: Database, jobId: number, language: DocumentLanguage) {
  const [letter] = await db
    .select()
    .from(coverLetters)
    .where(and(eq(coverLetters.jobId, jobId), eq(coverLetters.language, language)));
  return letter ?? null;
}

export async function saveLetter(
  db: Database,
  letter: { jobId: number; language: DocumentLanguage; body: string },
): Promise<void> {
  const change = { body: letter.body, updatedAt: new Date() };
  await db
    .insert(coverLetters)
    .values({ ...letter, ...change })
    .onConflictDoUpdate({ target: [coverLetters.jobId, coverLetters.language], set: change });
}

const isLanguage = (name: RegExp) => (item: { kind: string; title: string }) =>
  item.kind === "language" && name.test(item.title);

// The saved letter for a job, and a new draft from the CV and the post.
export async function getLetterPage(db: Database, job: Job, language: DocumentLanguage) {
  const [items, version, profile, letter, germanTexts] = await Promise.all([
    listCvItems(db),
    getCvVersion(db, job.id, language),
    getProfile(db),
    getLetter(db, job.id, language),
    language === "de" ? getGermanTexts(db) : {},
  ]);
  const content =
    version?.content ?? makeCv(items, [], { accepted: [], hidden: [], texts: germanTexts });
  const hasGermanTexts = Object.keys(version?.changes.texts ?? germanTexts).length > 0;
  const levelOf = (name: RegExp) => {
    const level = items.find(isLanguage(name))?.level ?? null;
    return level && writeLevel(level, language);
  };
  const levels = {
    german: profile.germanLevel ?? levelOf(/^(?:german|deutsch)/i),
    english: profile.englishLevel ?? levelOf(/^(?:english|englisch)/i),
  };
  return {
    isCvEmpty: items.length === 0,
    hasGermanTexts,
    saved: letter?.body ?? null,
    draft: draftLetter({
      job, match: matchJob(job, readMe(items, profile)), content, hasGermanTexts, person: profile,
      levels, language, month: new Date().toISOString().slice(0, 7),
    }),
    known: {
      skills: [...cvSkills(items)],
      levels: [levels.german, levels.english, ...items.map((item) => item.level)],
      companyName: job.companyName,
    },
  };
}
