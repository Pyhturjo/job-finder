import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openPglite, type OpenDatabase } from "@/db/client";
import { cvItems, jobs } from "@/db/schema";
import { readFilters } from "@/lib/job-filters";
import { type Match, matchGroup, matchJob, readMe } from "@/lib/match";
import { readNiceSkills } from "@/lib/parse/nice-skills";
import { readSkills } from "@/lib/parse/skills";
import { listJobs } from "@/server/jobs";
import { deleteAllData } from "@/server/my-data";
import { getProfile } from "@/server/profile";

const entry = { title: "", details: [], skills: [], level: null };
const cv = [
  { ...entry, kind: "project" as const, title: "Library app", details: ["Built the login with Django"], skills: ["Python", "PostgreSQL"] },
  { ...entry, kind: "skill" as const, title: "Tools", skills: ["Git", "Docker", "C", "Vue"] },
  { ...entry, kind: "language" as const, title: "German", level: "A2" },
];
const profile = {
  germanLevel: null, mode: "student" as const, cities: ["Berlin"], acceptRemote: true, maxHours: 20,
};
const me = readMe(cv, profile);
const job = {
  jobKind: "student", skills: ["Docker", "Git", "Python"], niceSkills: [] as string[],
  germanLevel: "none" as const, germanSource: "stated", city: "Berlin", workplace: null,
  minHours: 10, maxHours: 20,
};
const scored = (match: Match) => {
  if (match.score === null) throw new Error(match.reason);
  return match;
};
const score = (changes: object) => scored(matchJob({ ...job, ...changes }, me));
const part = (match: ReturnType<typeof score>, name: string) => match.parts.find((item) => item.name === name);

describe("what the post calls a plus", () => {
  const read = (html: string) => readNiceSkills("Werkstudent", html, readSkills(html.replace(/<[^>]+>/g, "\n")));
  it.each([
    ["<p>You know Python. React is a plus.</p>", ["React"]],
    ["<p>Erfahrung mit Java, idealerweise Kotlin</p>", ["Kotlin"]],
    ["<p>Node.js ist ein Muss; Docker von Vorteil</p>", ["Docker"]],
    ["<h3>Nice to have</h3><ul><li>AWS</li><li>Docker</li></ul><h3>Your tasks</h3><p>Write Python</p>", ["AWS", "Docker"]],
    ["<p><b>Bonus points:</b></p><ul><li>Kubernetes</li></ul><p>Must have</p><ul><li>SQL</li></ul>", ["Kubernetes"]],
    ["<p>Python is a plus.</p><p>You write Python every day.</p>", []],
    ["<p>Python, SQL</p>", []],
  ])("reads %s", (html, nice) => expect(read(html)).toEqual(nice));
});

describe("what you can do", () => {
  it("reads skills from every part and remembers where they are shown", () => {
    expect(me.skills.get("Django")).toEqual(["Library app"]);
    expect(me.skills.get("Docker")).toEqual([]);
    expect([...me.skills.keys()].sort()).toEqual(["C", "Django", "Docker", "Git", "PostgreSQL", "Python", "Vue.js"]);
  });
  it("takes the German level from Settings first, then from the CV", () => {
    expect(me.german).toBe("A2");
    expect(readMe(cv, { ...profile, germanLevel: "B1" }).german).toBe("B1");
    expect(readMe([{ ...cv[2], level: "native" }], profile).german).toBe("C2");
    expect(readMe([], profile).german).toBeNull();
  });
});

describe("the score", () => {
  it("adds up the points", () => {
    const match = score({});
    // 40 skills + 20/3 for the one skill in a project + 20 German + 5 + 5, of 90
    expect(match.score).toBe(Math.round(((40 + 20 / 3 + 20 + 10) / 90) * 100));
    expect(match.notStated).toEqual(["Skills that are a plus"]);
    expect(match.cap).toBeNull();
  });

  it("knows skills that come with another one, and close ones", () => {
    const { skills } = score({ skills: ["SQL", "JavaScript", "React", "Flask", "Java"] });
    expect(skills.map(({ skill, match, through }) => [skill, match, through])).toEqual([
      ["SQL", "yes", "PostgreSQL"], ["JavaScript", "yes", "Vue.js"], ["React", "partly", "Vue.js"],
      ["Flask", "partly", "Django"], ["Java", "no", null],
    ]);
  });

  it.each([
    ["Kubernetes", "Docker"], ["MySQL", "PostgreSQL"], ["FastAPI", "Django"], ["Angular", "Vue.js"],
  ])("gives half the points for %s, because the CV has %s", (skill, through) => {
    const match = score({ skills: [skill, skill, skill] });
    expect(match.skills[0]).toMatchObject({ match: "partly", through });
    expect(part(match, "Skills you need")?.points).toBe(20);
  });
  it("does not mix up skills that are far apart", () => {
    const { skills } = score({ skills: ["Java", "SAP", "AWS", "Swift", "Figma"] });
    expect(skills.map((skill) => skill.match)).toEqual(["no", "no", "no", "no", "no"]);
  });

  it("separates a must from a plus", () => {
    const match = score({ skills: ["Java", "Python"], niceSkills: ["Python"] });
    expect(part(match, "Skills you need")?.reason).toBe("0 of 1 in your CV");
    expect(part(match, "Skills that are a plus")?.reason).toBe("1 of 1 in your CV");
  });

  it("compares the extras when a post has no must", () => {
    const match = score({ niceSkills: job.skills });
    expect(part(match, "Skills you need")?.points).toBe(40);
  });

  it("is careful when a post names only one skill", () => {
    expect(score({ skills: ["Python"] }).score).toBeLessThan(75);
    expect(part(score({ skills: ["Python"] }), "Skills you need")?.points).toBeCloseTo(40 * 0.5);
  });

  it("leaves out what the post does not say", () => {
    const match = score({ germanLevel: null, city: null, minHours: null, maxHours: null });
    expect(match.notStated).toEqual(["German level", "City", "Hours", "Skills that are a plus"]);
    expect(match.parts.reduce((sum, item) => sum + item.max, 0)).toBe(60);
  });

  it.each([
    [{ germanLevel: "C1" }, "needs C1 German, you have A2"],
    [{ minHours: 35, maxHours: 40 }, "needs 35 hours a week, you have 20"],
    [{ city: "Hamburg" }, "Hamburg is not one of your cities"],
  ])("stops at 40 for %j", (changes, reason) => {
    const match = score(changes);
    expect(match.score).toBe(40);
    expect(match.cap).toBe(`Not more than 40: ${reason}.`);
  });

  it("does not stop at 40 for a small gap, a guess or a remote job", () => {
    expect(part(score({ germanLevel: "B1" }), "German")?.points).toBe(10);
    expect(score({ germanLevel: "B1" }).cap).toBeNull();
    expect(score({ germanLevel: "C1", germanSource: "guessed" }).cap).toBeNull();
    expect(score({ city: "Hamburg", workplace: "remote" }).cap).toBeNull();
  });

  it("gives no score when there is nothing to compare", () => {
    expect(matchJob({ ...job, skills: [] }, me)).toMatchObject({ score: null });
    expect(matchJob({ ...job, jobKind: "full_time" }, me)).toMatchObject({ score: null });
    expect(matchJob(job, readMe([], profile))).toMatchObject({ score: null, reason: expect.stringContaining("My CV") });
  });

  it("names the groups", () => {
    expect([75, 74, 50, 49].map(matchGroup)).toEqual(["strong", "maybe", "maybe", "weak"]);
  });
});

describe("the jobs list", () => {
  let database: OpenDatabase;
  beforeAll(async () => {
    database = await openPglite();
  });
  beforeEach(() => deleteAllData(database.db));
  afterAll(() => database.close());

  async function add(count: number) {
    await database.db.insert(jobs).values(
      Array.from({ length: count }, (_, index) => ({
        source: "lever" as const, externalId: `${index}`, title: `Job ${index}`, companyName: "Example",
        descriptionHtml: "", descriptionText: "", jobKind: "student" as const, isSoftware: true,
        // Job 29 fits best, job 0 names no skill.
        skills: index === 0 ? [] : index === 29 ? ["Docker", "Git", "Python"] : ["Java", "Rust", "Swift"],
        postedAt: new Date(Date.now() - index * 60_000),
      })),
    );
  }
  const list = async (page: string) =>
    listJobs(database.db, readFilters({ sort: "match", page }), await getProfile(database.db));

  it("puts the best match first and a job without a score last", async () => {
    await add(30);
    await database.db.insert(cvItems).values({ kind: "skill", title: "Tools", skills: ["Python", "Git", "Docker"] });
    const [first, second] = [await list("1"), await list("2")];
    expect(first.rows).toHaveLength(25);
    expect(first.rows.slice(0, 3).map((row) => row.title)).toEqual(["Job 29", "Job 1", "Job 2"]);
    expect(second.rows.map((row) => row.title)).toEqual(["Job 25", "Job 26", "Job 27", "Job 28", "Job 0"]);
    expect(second.rows.at(-1)?.match.score).toBeNull();
  });

  it("stays newest first without a CV", async () => {
    await add(3);
    const { rows, hasCv } = await list("1");
    expect(hasCv).toBe(false);
    expect(rows.map((row) => row.title)).toEqual(["Job 0", "Job 1", "Job 2"]);
  });
});
