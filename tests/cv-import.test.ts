import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openPglite, type OpenDatabase } from "@/db/client";
import { type CvKind, readCvForm } from "@/lib/cv";
import { type CvImport, findEntries } from "@/lib/cv-import/find-entries";
import { findSame } from "@/lib/cv-import/find-same";
import { readHeading } from "@/lib/cv-import/headings";
import { textToLines } from "@/lib/cv-import/line";
import { readCvFile } from "@/lib/cv-import/read-file";
import { parseMonth, readPeriod, writeMonth } from "@/lib/months";
import { addCvItem, getCv, saveImport } from "@/server/cv";
import { deleteAllData } from "@/server/my-data";

// The people in the sample files are invented.
const sample = async (name: string) =>
  findEntries(await readCvFile(name, new Uint8Array(readFileSync(`tests/fixtures/${name}`))));
const fromText = (text: string) => findEntries(textToLines(text));
const part = ({ drafts }: CvImport, kind: CvKind) =>
  drafts.filter((draft) => draft.kind === kind).map((draft) => draft.values);

describe("dates", () => {
  it.each([
    ["Oct 2024", "2024-10"], ["October 2024", "2024-10"], ["10/2024", "2024-10"], ["3.2024", "2024-03"],
    ["März 2023", "2023-03"], ["Dez. 2023", "2023-12"], ["Sept '22", "2022-09"], ["2024-10", "2024-10"],
    ["2022", "2022"], ["13/2024", null], ["2024-13", null], ["summer 2024", null], ["", null],
  ])("reads %s", (text, month) => expect(parseMonth(text)).toBe(month));

  it.each([
    ["Intern\tJan 2022 – Mar 2023", "2022-01", "2023-03", "Intern"],
    ["Oktober 2022 – heute", "2022-10", null, ""],
    ["seit 04/2024 Tutor", "2024-04", null, "Tutor"],
    ["HSC, 2019", null, "2019", "HSC"],
    ["Degree (2018-2022)", "2018", "2022", "Degree"],
    ["2021 to Present | Shop", "2021", null, "Shop"],
  ])("finds the period in %s", (text, start, end, rest) =>
    expect(readPeriod(text)).toEqual({ start, end, rest }));

  it("does not take other numbers for a date", () => {
    for (const text of ["GPA 3.45/4.00", "+880 1700 000000", "Room 20201"]) {
      expect(readPeriod(text)).toBeNull();
    }
  });

  it("writes a month the way you type it", () => {
    expect([writeMonth("2026-10"), writeMonth("2026"), writeMonth(null)]).toEqual(["10/2026", "2026", ""]);
  });
});

it.each([
  ["EDUCATION", "education"], ["E D U C A T I O N", "education"], ["Academic Qualification:", "education"],
  ["Akademische Ausbildung", "education"], ["Career Objective", "summary"], ["Work Experience", "experience"],
  ["Berufserfahrung", "experience"], ["Praktische Erfahrung", "experience"], ["Personal Projects", "project"],
  ["Technical Skills", "skill"], ["IT-Kenntnisse", "skill"], ["Sprachkenntnisse", "language"],
  ["Language Proficiency", "language"], ["Certifications", "course"], ["Persönliche Daten", "private"],
  ["Hobbies & Interests", "other"], ["Sample University", null], ["Worked with a team on projects", null],
])("reads the heading %s", (text, section) => expect(readHeading(text)).toBe(section));

describe("sample files", () => {
  it("reads an English PDF", async () => {
    const cv = await sample("cv-english.pdf");
    expect(cv.drafts.map((draft) => draft.kind).join()).toBe(
      "summary,education,education,experience,experience,project,project,skill,skill,skill,education,language,language,language",
    );
    expect(part(cv, "education")[0]).toEqual({
      title: "Bachelor of Science in Computer Science and Engineering",
      organisation: "Sample University of Engineering, Dhaka, Bangladesh",
      startMonth: "2020-01", endMonth: "2023-12", details: "CGPA: 3.45/4.00", skills: "", links: "",
    });
    expect(part(cv, "experience")[0]).toMatchObject({
      title: "Junior Python Developer", startMonth: "2024-06", endMonth: "",
      details:
        "Built REST APIs with Django and PostgreSQL for the order system that more than two hundred shops in the whole country use every day\nWrote 40 tests with pytest",
    });
    expect(part(cv, "project")[0]).toMatchObject({
      title: "Library App", skills: "Python, Flask, SQLite", links: "https://github.com/mina-example/library",
    });
    expect(cv.leftOver).toEqual(["Chess, hiking"]);
  });

  it("leaves the name, contact details and references out", async () => {
    for (const name of ["cv-english.pdf", "cv-english.docx", "cv-german-two-columns.pdf"]) {
      const text = JSON.stringify(await sample(name));
      expect(text).not.toMatch(/@|\+880|\+49|Mina|Jonas B|Someone|Musterstraße/);
    }
  });

  it("reads a German PDF with two columns", async () => {
    const cv = await sample("cv-german-two-columns.pdf");
    expect(part(cv, "experience")).toMatchObject([
      { title: "Werkstudent Softwareentwicklung", organisation: "Muster GmbH, Berlin", startMonth: "2024-03", endMonth: "" },
      { title: "Praktikant", organisation: "Beispiel AG, Hamburg", startMonth: "2022-07", endMonth: "2022-09" },
    ]);
    expect(part(cv, "education")[1]).toMatchObject({ title: "Abitur", organisation: "Muster-Gymnasium", details: "Note 1,8" });
    expect(part(cv, "skill")).toEqual([{ title: "Skills", skills: "Python, Java, SQL, Git" }]);
  });

  it("reads Word files", async () => {
    const cv = await sample("cv-english.docx");
    expect(part(cv, "experience")).toMatchObject([
      { title: "Backend Developer", organisation: "Example Soft Ltd., Dhaka", startMonth: "2024-06" },
      { title: "Intern", organisation: "Sample Tech, Remote", endMonth: "2023", details: "Fixed bugs in Flask" },
    ]);
    expect(part(cv, "project").map((project) => project.title)).toEqual(["Library App (Python, Flask)", "Weather Bot"]);

    const columns = await sample("cv-two-columns.docx");
    expect(part(columns, "skill")).toEqual([{ title: "Skills", skills: "Python, Java, Spring Boot" }]);
    expect(part(columns, "education")).toMatchObject([{ title: "Master of Science", startMonth: "2026-10" }]);
  });

  it("explains which files don't work", async () => {
    const read = (name: string, ...bytes: number[]) => readCvFile(name, new Uint8Array(bytes));
    await expect(read("cv.png", 1, 2, 3)).rejects.toThrow("Choose a PDF");
    await expect(read("cv.doc", 0xd0, 0xcf, 0x11, 0xe0)).rejects.toThrow("old Word format");
    await expect(read("cv.docx", 0x50, 0x4b, 3, 4)).rejects.toThrow("could not be read");
    await expect(read("cv.txt", 65, 66)).rejects.toThrow("No text was found");
  });
});

describe("finding entries", () => {
  it("never guesses a language level", () => {
    const { drafts } = fromText("LANGUAGES\nEnglish: fluent\nGerman - B1\nBangla (mother tongue)\nHindi");
    expect(drafts.map((draft) => [draft.values.title, draft.values.level])).toEqual([
      ["English", ""], ["German", "B1"], ["Bangla", "native"], ["Hindi", ""],
    ]);
    expect(drafts[0].note).toContain("“fluent”");
  });

  it("splits projects without dates and bullets", () => {
    const cv = fromText(
      "Projects:\n1. Online Shop\nTechnologies used: PHP, MySQL\nA shop with a cart and an admin page.\n2. Chat App\nTech stack: Node.js and React\nMessages in real time.",
    );
    expect(part(cv, "project")).toMatchObject([
      { title: "Online Shop", skills: "PHP, MySQL", details: "A shop with a cart and an admin page." },
      { title: "Chat App", skills: "Node.js, React" },
    ]);
  });

  it("reads a table of degrees", () => {
    const cv = fromText(
      "Academic Qualification\nDegree\tInstitute\tYear\tResult\nB.Sc. in CSE\tExample University\t2023\tCGPA 3.50\nHSC\tExample College\t2018\tGPA 5.00",
    );
    expect(part(cv, "education")).toMatchObject([
      { title: "B.Sc. in CSE", organisation: "Example University", endMonth: "2023", details: "CGPA 3.50" },
      { title: "HSC", organisation: "Example College", endMonth: "2018" },
    ]);
  });

  it("reads spoken languages inside the skills", () => {
    const cv = fromText("Skills\nProgramming: Python (Django, Flask), SQL\nLanguages: English (C1), German (A2)");
    expect(part(cv, "skill")).toEqual([{ title: "Programming", skills: "Python (Django / Flask), SQL" }]);
    expect(part(cv, "language")).toHaveLength(2);
  });

  it("keeps links without https as text and drops nothing", () => {
    const cv = fromText("Projects\nBot\n- Runs at http://example.com/bot\n- Code: github.com/sample/bot");
    expect(part(cv, "project")[0]).toMatchObject({
      details: "Runs at http://example.com/bot", links: "https://github.com/sample/bot",
    });
  });

  it("finds nothing in a text without headings", () => {
    expect(fromText("Dear team,\nhello").drafts).toEqual([]);
  });
});

describe("saving", () => {
  let database: OpenDatabase;
  beforeAll(async () => {
    database = await openPglite();
  });
  beforeEach(() => deleteAllData(database.db));
  afterAll(() => database.close());

  const input = (kind: CvKind, values: Record<string, string>) => readCvForm(kind, values).data!;

  it("accepts what the sample files give, except for a missing level", async () => {
    const { drafts } = await sample("cv-english.pdf");
    const wrong = drafts.filter((draft) => !readCvForm(draft.kind, draft.values).success);
    expect(wrong.map((draft) => draft.values.title)).toEqual(["English"]);
  });

  it("adds new entries and replaces known ones", async () => {
    const { db } = database;
    await addCvItem(db, "language", input("language", { title: "German", level: "A1" }));
    const [german] = (await getCv(db)).language;
    const draft = { kind: "language" as const, values: { title: "german ", level: "A2" } };
    expect(findSame(draft, [german])).toBe(german.id);

    await saveImport(db, [
      { kind: "language", input: input("language", draft.values), replaces: german.id },
      { kind: "language", input: input("language", { title: "English", level: "C1" }), replaces: null },
    ]);
    const { language } = await getCv(db);
    expect(language.map(({ id, title, level }) => [id === german.id, title, level])).toEqual([
      [true, "german", "A2"], [false, "English", "C1"],
    ]);
  });

  it("does not mix up the same job at two companies", () => {
    const job = { kind: "experience" as const, values: { title: "Intern", organisation: "Muster AG" } };
    expect(findSame(job, [{ id: 1, title: "Intern", organisation: "Example Ltd" }])).toBeNull();
  });
});
