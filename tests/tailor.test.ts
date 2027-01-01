import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { extractText } from "unpdf";
import { openPglite, type OpenDatabase } from "@/db/client";
import { coverLetters, cvItems, cvVersions, jobs } from "@/db/schema";
import { checkLetter, countWords, draftLetter } from "@/lib/documents/letter";
import { checkForGermany } from "@/lib/documents/germany-check";
import { writeAvailability, writePeriod, writePermit } from "@/lib/documents/words";
import { contactSchema } from "@/lib/forms";
import { matchJob, readMe } from "@/lib/match";
import { readPostParts } from "@/lib/parse/post-parts";
import { findGermanSentence } from "@/lib/parse/german-level";
import {
  checkTexts, checkWording, countShown, type CvContent, findCuts, findGaps, findProblems, type Item,
  itemKey, makeCv, suggestChanges, toContent,
} from "@/lib/tailor";
import { renderCv } from "@/server/cv-pdf";
import {
  getCvVersion, getGermanTexts, getLetterPage, saveCvVersion, saveLetter,
} from "@/server/documents";
import { getJob } from "@/server/jobs";
import { deleteAllData, exportData } from "@/server/my-data";
import { getProfile, saveProfile } from "@/server/profile";

const empty = {
  organisation: null, startMonth: null, endMonth: null, details: [], skills: [], links: [], level: null,
};
// An invented person.
const items: Item[] = [
  { ...empty, id: 1, kind: "summary", title: "", details: ["Student who builds web apps with Python."] },
  { ...empty, id: 2, kind: "education", title: "M.Sc. Computer Science", organisation: "Example University", startMonth: "2026-10" },
  { ...empty, id: 3, kind: "project", title: "Photo page", details: ["Made a page with HTML"] },
  { ...empty, id: 4, kind: "project", title: "Chess game", details: ["Wrote a chess game"] },
  { ...empty, id: 5, kind: "project", title: "Notes", details: ["Saved notes in a file"] },
  {
    ...empty, id: 6, kind: "project", title: "Library app", startMonth: "2025-04", endMonth: "2025-09",
    details: ["Chose the colours", "Built the login with Django", "Made search 40% faster with PostgreSQL"],
    skills: ["Docker"], links: ["https://github.com/example/library"],
  },
  { ...empty, id: 7, kind: "experience", title: "Developer", organisation: "Muster GmbH", startMonth: "2024-01", endMonth: "2024-06", details: ["Fixed errors in a web shop"] },
  { ...empty, id: 8, kind: "skill", title: "Tools", skills: ["Git", "Postgres", "Python"] },
  { ...empty, id: 9, kind: "language", title: "German", level: "A2" },
];
const job = {
  title: "Werkstudent Backend (m/w/d)",
  descriptionText: "You know Python, PostgreSQL, Docker and Kubernetes.",
  skills: ["Docker", "Kubernetes", "PostgreSQL", "Python"], niceSkills: [] as string[],
};
const changes = suggestChanges(items, job);
const all = changes.map((change) => change.id);
const none = { accepted: [], hidden: [], texts: {} };

describe("the suggested changes", () => {
  it("chooses, sorts and uses the post's words, and nothing else", () => {
    const cv = makeCv(items, changes, { ...none, accepted: all });
    expect(cv.projects[0].title).toBe("Library app");
    expect(cv.projects).toHaveLength(3);
    expect(cv.projects[0].details[0]).toBe("Made search 40% faster with PostgreSQL");
    expect(cv.skills[0].skills).toEqual(expect.arrayContaining(["Docker", "PostgreSQL", "Git"]));
    expect(cv.skills[0].skills).not.toContain("Postgres");
    expect(JSON.stringify(cv)).not.toContain("Kubernetes");
    expect(findProblems(cv, items)).toEqual([]);
    expect(countShown(cv, job)).toBe(3);
  });
  it("changes nothing without a yes", () => {
    expect(makeCv(items, changes, none)).toEqual(toContent(items));
  });
  it("leaves out what you hide", () => {
    const cv = makeCv(items, changes, { ...none, hidden: [itemKey(4), "Chose the colours"] });
    expect(cv.projects.map((entry) => entry.title)).not.toContain("Chess game");
    expect(JSON.stringify(cv)).not.toContain("Chose the colours");
  });
  it("first suggests to cut points that don't help", () => {
    const keys = findCuts(toContent(items), job).map((cut) => cut.key);
    expect(keys).not.toContain("Made search 40% faster with PostgreSQL");
    expect(keys[0]).toBe("Built the login with Django");
    expect(keys.some((key) => key.startsWith("item-"))).toBe(true);
  });
});

describe("the checks against invented facts", () => {
  const original = "Made search 40% faster with PostgreSQL";
  it.each([
    ["a new skill", "Made search 40% faster with PostgreSQL and Kubernetes"],
    ["a new number", "Made search 90% faster with PostgreSQL"],
    ["an extra number", "Made search 40% faster for 500 users with PostgreSQL"],
    ["a language level", "Made search 40% faster with PostgreSQL, fluent German"],
    ["an exact level", "Made search 40% faster with PostgreSQL, German C1"],
  ])("refuses %s", (_name, wording) => {
    expect(checkWording(original, wording, items)).toHaveLength(1);
    expect(Object.keys(checkTexts({ [original]: wording }, items))).toEqual([original]);
  });
  it.each(["Sped up the search by 40% with PostgreSQL", "Die Suche mit PostgreSQL um 40 % beschleunigt"])(
    "allows other words: %s",
    (wording) => expect(checkWording(original, wording, items)).toEqual([]),
  );

  const content = toContent(items);
  const broken: [string, CvContent][] = [
    ["a skill in the list", { ...content, skills: [{ itemId: 8, title: "Tools", skills: ["Kubernetes"] }] }],
    ["a higher level", { ...content, languages: [{ itemId: 9, title: "German", level: "C1" }] }],
    ["other dates", { ...content, experience: [{ ...content.experience[0], endMonth: "2025-06" }] }],
    ["a job that is not in the CV", { ...content, experience: [{ ...content.experience[0], itemId: 99 }] }],
  ];
  it.each(broken)("finds %s in a finished CV", (_name, cv) => {
    expect(findProblems(cv, items)).toHaveLength(1);
  });
});

describe("times and dates", () => {
  const entry = (startMonth: string, endMonth: string | null) => ({
    itemId: 1, title: "", organisation: null, startMonth, endMonth, details: [], links: [],
  });
  const gaps = (...entries: ReturnType<typeof entry>[]) =>
    findGaps({ ...toContent([]), education: entries }, "2027-01");
  it("warns about more than three empty months", () => {
    expect(gaps(entry("2020-01", "2024-03"), entry("2024-10", null))).toEqual([
      { from: "2024-03", to: "2024-10" },
    ]);
    expect(gaps(entry("2020-01", "2024-03"), entry("2024-07", null))).toEqual([]);
    expect(gaps(entry("2020", "2023"), entry("2024", null))).toEqual([]);
  });
  it("writes dates in both languages", () => {
    const period = { startMonth: "2024-10", endMonth: null };
    expect(writePeriod(period, "en")).toBe("Oct 2024 – today");
    expect(writePeriod(period, "de")).toBe("10/2024 – heute");
    expect(writePeriod({ startMonth: "2022", endMonth: "2022" }, "en")).toBe("2022");
  });
});

const person = {
  fullName: "Jürgen Beispiel", email: "j@example.com", phone: null, address: "12345 Köln",
  links: ["https://github.com/example"], availableFrom: "2027-03-01", maxHours: 20,
  workPermit: null,
};

describe("the PDF", () => {
  const read = async (content: CvContent, language: "en" | "de", change = {}) => {
    const pdf = await renderCv({ content, person: { ...person, ...change }, language });
    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    return { text, totalPages };
  };
  const inOrder = (text: string, words: string[]) => {
    const places = words.map((word) => text.indexOf(word));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  };
  it("has the English parts in order on one page", async () => {
    const { text, totalPages } = await read(toContent(items), "en");
    expect(totalPages).toBe(1);
    inOrder(text, ["Jürgen Beispiel", "Profile", "Education", "Skills", "Projects", "Experience", "Languages"]);
    expect(text).toContain("Available from 1 March 2027, up to 20 hours a week");
  });
  it("has the German parts in order, with umlauts that can be copied", async () => {
    const wording = "Größere Änderungen geprüft, schöne flexible Oberflächen für die Straße";
    const cv = makeCv(items, [], { ...none, texts: { "Fixed errors in a web shop": wording } });
    const { text, totalPages } = await read(cv, "de");
    expect(totalPages).toBe(1);
    inOrder(text, [
      "Persönliche Daten", "Profil\n", "Ausbildung", "Berufserfahrung", "Projekte", "Kenntnisse", "Sprachen",
    ]);
    expect(text).toContain(wording);
    expect(text).toContain("01/2024 – 06/2024");
  });
  it("names a work permit near the top, but only one that you have", async () => {
    const student = await read(toContent(items), "de", { workPermit: "student" });
    inOrder(student.text, ["Arbeitserlaubnis", "140 volle oder 280 halbe", "Profil\n"]);
    const notYet = await read(toContent(items), "en", { workPermit: "not_yet" });
    expect(notYet.text).not.toMatch(/permit/i);
  });
});

describe("the letter", () => {
  const details = {
    jobKind: "student", germanLevel: null, germanSource: "unknown", city: null, workplace: null,
    minHours: null, maxHours: null,
  };
  const settings = { germanLevel: null, mode: "student" as const, cities: [], acceptRemote: true, maxHours: 20 };
  const draft = (language: "en" | "de", hasGermanTexts = false) =>
    draftLetter({
      job: { title: job.title, companyName: "SAP" }, match: matchJob({ ...job, ...details }, readMe(items, settings)),
      content: makeCv(items, changes, { ...none, accepted: all }), hasGermanTexts, person,
      levels: { german: "A2", english: null }, language, month: "2027-01",
    });
  const known = { skills: ["Python", "PostgreSQL", "Docker", "Django"], levels: ["A2"], companyName: "SAP" };

  it("uses the best project and leaves a gap for your own reason", () => {
    const letter = draft("en");
    expect(letter).toContain("“Library app”");
    expect(letter).toContain("“Werkstudent Backend”");
    expect(letter).toContain("currently studying M.Sc. Computer Science");
    expect(letter).not.toContain("Kubernetes");
    expect(countWords(letter)).toBeLessThan(200);
    expect(checkLetter(letter, known)).toEqual(["One gap in [brackets] is still open."]);
  });
  it("puts no English sentences into a German letter", () => {
    expect(draft("de")).not.toContain("Built the login");
    expect(draft("de")).toContain("Ich kann ab dem 1. März 2027 anfangen.");
    expect(draft("de").match(/\[/g)).toHaveLength(2);
    expect(draft("de", true).match(/\[/g)).toHaveLength(1);
  });
  it("finds invented skills, levels and too many words", () => {
    expect(checkLetter("I know Kubernetes. My German is C1.", known)).toHaveLength(2);
    expect(checkLetter("word ".repeat(251), known)[0]).toContain("251 words");
  });
});

describe("the German post helper", () => {
  const html =
    "<p>Wir sind toll</p><h3>Deine Aufgaben</h3><ul><li>Du testest Software</li></ul><p><strong>Das bringst du mit:</strong></p><ul><li>Python</li><li>Gute Deutschkenntnisse (B2)</li></ul><h3>Wir bieten</h3><ul><li>Obst</li></ul>";
  it("finds tasks and requirements by their headings", () => {
    expect(readPostParts(html)).toEqual({
      tasks: ["Du testest Software"], needs: ["Python", "Gute Deutschkenntnisse (B2)"],
    });
    const pasted = "<p>Dein Profil</p><p>- Python</p><p>- Git</p><p>Wir bieten</p><p>- Obst</p>";
    expect(readPostParts(pasted)).toEqual({ tasks: [], needs: ["Python", "Git"] });
    const mixed = "<h3>Aufgaben</h3><p>Unser Projekt ist neu.</p><p>Im Team:</p><p>-</p><p>Du testest</p><h3>Wir suchen Dich</h3><ul><li>SQL</li><li>---</li></ul><p>Warum wir?</p><ul><li>Obst</li></ul>";
    expect(readPostParts(mixed)).toEqual({ tasks: ["Du testest"], needs: ["SQL"] });
    expect(readPostParts("<h2>Was erwartet dich?</h2><p>Du hilfst im Support.</p>").tasks).toEqual(["Du hilfst im Support."]);
    expect(readPostParts("<p>Ruf uns an</p>")).toEqual({ tasks: [], needs: [] });
  });
  it("quotes the sentence with the German level", () => {
    const text = "Python\n- Gute Deutschkenntnisse (B2)\nObst";
    expect(findGermanSentence(text, "B2")).toBe("Gute Deutschkenntnisse (B2)");
    expect(findGermanSentence("Python", "B2")).toBeNull();
  });
});

describe("the Germany check", () => {
  const check = (change: object, content = toContent(items)) =>
    checkForGermany(content, { ...person, germanLevel: null, ...change }).map((point) => point.isFine);
  it("looks for the permit, the start date and the German level", () => {
    expect(check({})).toEqual([false, true, true]);
    expect(check({ workPermit: "not_yet" })).toEqual([false, true, true]);
    expect(check({ workPermit: "student", availableFrom: null })).toEqual([true, false, true]);
    expect(check({}, { ...toContent(items), languages: [] })).toEqual([false, true, false]);
  });
  it("finds a German level that is different in Settings", () => {
    expect(check({ germanLevel: "A2" })[2]).toBe(true);
    expect(check({ germanLevel: "C1" })[2]).toBe(false);
  });
  it("writes no permit without one", () => {
    expect(writePermit({ workPermit: null }, "en")).toBeNull();
    expect(writePermit({ workPermit: "not_yet" }, "de")).toBeNull();
  });
});

describe("contact details", () => {
  const values = { fullName: "Jürgen", email: "", phone: "", address: "", links: "", availableFrom: "" };
  it("only takes https links and real email addresses", () => {
    expect(contactSchema.parse(values)).toMatchObject({ email: null, links: [], availableFrom: null, workPermit: null });
    expect(contactSchema.safeParse({ ...values, links: "javascript:alert(1)" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...values, email: "me" }).success).toBe(false);
  });
  it("writes when you can start", () => {
    expect(writeAvailability({ ...person, availableFrom: null }, "de")).toBe("bis zu 20 Stunden pro Woche");
  });
});

describe("saving", () => {
  let database: OpenDatabase;
  beforeAll(async () => {
    database = await openPglite();
  });
  afterAll(() => database.close());
  // The database gives the ids itself.
  const rows = items.map(({ id, ...item }) => ({ ...item, sortOrder: id }) as typeof cvItems.$inferInsert);
  let jobId = 0;
  beforeEach(async () => {
    const { db } = database;
    await deleteAllData(db);
    await db.insert(cvItems).values(rows);
    await saveProfile(db, person);
    const [saved] = await db
      .insert(jobs)
      .values({
        ...job, source: "manual", externalId: "1", companyName: "Example GmbH",
        descriptionHtml: "", jobKind: "student", isSoftware: true,
      })
      .returning();
    jobId = saved.id;
  });
  const save = async (language: "en" | "de", choices = { ...none, accepted: all }) => {
    const { db } = database;
    const found = await getJob(db, jobId);
    return saveCvVersion(db, { job: found!.job, language, choices, profile: await getProfile(db) });
  };

  it("saves a CV, and saving again replaces it", async () => {
    expect(await save("en")).toEqual({ ok: true, pages: 1 });
    await save("en");
    expect(await database.db.$count(cvVersions)).toBe(1);
    expect(await getCvVersion(database.db, jobId, "en")).toMatchObject({
      keywordBefore: 2, keywordAfter: 3, pages: 1,
    });
  });
  it("saves nothing when a text says something new", async () => {
    const text = "Wrote a chess game";
    const result = await save("en", { ...none, texts: { [text]: "Wrote a chess game with 900 users" } });
    expect(result).toMatchObject({ ok: false, problems: { [text]: [expect.stringContaining("900")] } });
    expect(await database.db.$count(cvVersions)).toBe(0);
  });
  it("keeps job titles in an English CV", async () => {
    await save("en", { ...none, texts: { Developer: "Senior Developer" } });
    const version = await getCvVersion(database.db, jobId, "en");
    expect(version?.content.experience[0].title).toBe("Developer");
  });
  it("counts the pages of a long CV", async () => {
    const details = Array.from({ length: 70 }, (_, index) => `Point ${"x".repeat(index + 1)}`);
    await database.db.insert(cvItems).values({ kind: "project", title: "Long", details, sortOrder: 99 });
    expect(await save("en", none)).toMatchObject({ ok: true, pages: 2 });
  });
  it("uses the German texts again and deletes everything", async () => {
    const { db } = database;
    const texts = { Developer: "Entwickler" };
    await save("de", { ...none, texts });
    expect(await getGermanTexts(db)).toEqual(texts);
    const found = await getJob(db, jobId);
    expect(await getLetterPage(db, found!.job, "de")).toMatchObject({ hasGermanTexts: true, saved: null });
    await saveLetter(db, { jobId, language: "de", body: "Hallo" });
    await saveLetter(db, { jobId, language: "de", body: "Guten Tag" });
    expect(await getLetterPage(db, found!.job, "de")).toMatchObject({ saved: "Guten Tag" });
    expect(JSON.stringify(await exportData(db))).toContain("Guten Tag");
    await deleteAllData(db);
    expect((await db.$count(cvVersions)) + (await db.$count(coverLetters))).toBe(0);
  });
});
