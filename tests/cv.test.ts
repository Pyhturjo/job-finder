import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openPglite, type OpenDatabase } from "@/db/client";
import { cvItems } from "@/db/schema";
import { type CvKind, formatPeriod, readCvForm } from "@/lib/cv";
import { addCvItem, changeCvItem, deleteCvItem, getCv, getCvItem, moveCvItem } from "@/server/cv";
import { deleteAllData, exportData } from "@/server/my-data";

let database: OpenDatabase;
beforeAll(async () => {
  database = await openPglite();
});
beforeEach(() => deleteAllData(database.db));
afterAll(() => database.close());

function read(kind: CvKind, values: Record<string, string>) {
  const input = readCvForm(kind, values);
  if (!input.success) throw input.error;
  return input.data;
}
const problems = (kind: CvKind, values: Record<string, string>) =>
  readCvForm(kind, values).error?.issues.map((issue) => issue.path.join("."));

const project = {
  title: "Library app", details: "- Built the login\n\n• Wrote tests\n", skills: "Python, SQL; python",
  startMonth: "2025-04", endMonth: "", links: "https://example.com/library",
};

describe("the CV form", () => {
  it("reads lines, skills and links", () => {
    expect(read("project", project)).toEqual({
      title: "Library app", organisation: null, startMonth: "2025-04", endMonth: null,
      details: ["Built the login", "Wrote tests"], skills: ["Python", "SQL"],
      links: ["https://example.com/library"], level: null,
    });
  });

  it("keeps the spelling of a skill and a minus inside a line", () => {
    const { details, skills } = read("project", { ...project, details: "-5 % costs - twice", skills: "C++, .NET" });
    expect(details).toEqual(["-5 % costs - twice"]);
    expect(skills).toEqual(["C++", ".NET"]);
  });

  it("names the fields with a problem", () => {
    expect(problems("project", {})).toEqual(["title", "details"]);
    expect(problems("experience", { title: "Intern" })).toEqual(["organisation"]);
    expect(problems("skill", { title: "Tools", skills: " , " })).toEqual(["skills"]);
    expect(problems("language", { title: "German" })).toEqual(["level"]);
    expect(problems("project", { ...project, endMonth: "2025-03" })).toEqual(["endMonth"]);
    expect(problems("project", { ...project, startMonth: "2025-04", endMonth: "2025" })).toBeUndefined();
    expect(problems("project", { ...project, startMonth: "summer" })).toEqual(["startMonth"]);
    expect(problems("project", { ...project, startMonth: "2025-13" })).toEqual(["startMonth"]);
  });

  it("accepts only safe links", () => {
    expect(problems("project", { ...project, links: "javascript:alert(1)" })).toEqual(["links"]);
    expect(problems("project", { ...project, links: "http://example.com" })).toEqual(["links"]);
  });

  it("ignores fields that a part does not have", () => {
    const language = read("language", { title: "German", level: "A2", skills: "Python", details: "x" });
    expect(language).toMatchObject({ level: "A2", skills: [], details: [] });
    expect(read("summary", { title: "x", details: "I study." }).title).toBe("About me");
  });
});

describe("the saved CV", () => {
  const add = (title: string, kind: CvKind = "project") =>
    addCvItem(database.db, kind, read(kind, { ...project, organisation: "x", title }));
  const titles = async () => (await getCv(database.db)).project.map((item) => item.title).join("");

  it("adds, changes and deletes an entry", async () => {
    await add("A");
    const [{ id }] = (await getCv(database.db)).project;
    expect(await changeCvItem(database.db, id, "project", read("project", { ...project, title: "B" }))).toBe(true);
    expect((await getCvItem(database.db, id))?.title).toBe("B");
    // An entry never changes to another part.
    expect(await changeCvItem(database.db, id, "skill", read("skill", { title: "S", skills: "Git" }))).toBe(false);

    await deleteCvItem(database.db, id);
    expect(await getCvItem(database.db, id)).toBeNull();
  });

  it("moves an entry inside its part only", async () => {
    for (const title of ["A", "B", "C"]) await add(title);
    await add("Job", "experience");
    const [a, , c] = (await getCv(database.db)).project;

    await moveCvItem(database.db, c.id, -1);
    expect(await titles()).toBe("ACB");
    await moveCvItem(database.db, a.id, -1); // already first
    expect(await titles()).toBe("ACB");
    await moveCvItem(database.db, a.id, 1);
    expect(await titles()).toBe("CAB");
    await add("D");
    expect(await titles()).toBe("CABD");
  });

  it("is part of the export and of 'delete everything'", async () => {
    await add("A");
    expect((await exportData(database.db)).cvItems).toHaveLength(1);
    await deleteAllData(database.db);
    expect(await database.db.$count(cvItems)).toBe(0);
  });
});

it("writes the period in words", () => {
  expect(formatPeriod("2024-10", null)).toBe("Oct 2024 – today");
  expect(formatPeriod("2024-10", "2025-03")).toBe("Oct 2024 – Mar 2025");
  expect(formatPeriod("2024-10", "2024-10")).toBe("Oct 2024");
  expect(formatPeriod("2019", "2023-06")).toBe("2019 – Jun 2023");
  expect(formatPeriod(null, "2023")).toBe("2023");
  expect(formatPeriod(null, null)).toBeNull();
});
