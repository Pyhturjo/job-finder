import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openPglite, type OpenDatabase } from "@/db/client";
import { applications, companies, jobs, profile } from "@/db/schema";
import { compareCities } from "@/lib/city-stats";
import { formatAge } from "@/lib/labels";
import { pastedJobSchema, profileSchema } from "@/lib/forms";
import { activeFilters, jobsUrl, readFilters } from "@/lib/job-filters";
import { htmlToBlocks } from "@/lib/parse/blocks";
import { setStatus } from "@/server/applications";
import { getCityComparison } from "@/server/cities";
import { addCompany, addStarterCompanies, listCompanies, removeCompany } from "@/server/companies";
import { getJob } from "@/server/jobs";
import { addPastedJob } from "@/server/manual-jobs";
import { deleteAllData, exportData } from "@/server/my-data";
import { getProfile, saveProfile } from "@/server/profile";

let database: OpenDatabase;
beforeAll(async () => {
  database = await openPglite();
});
beforeEach(() => deleteAllData(database.db));
afterAll(() => database.close());

describe("filters in the page address", () => {
  it("reads good values and ignores wrong ones", () => {
    expect(readFilters({ city: ["Berlin", "Bonn"], german: "Z9", page: "-1", q: "" })).toEqual({
      city: "Berlin", show: "software", page: 1, sort: "newest",
    });
  });
  it("makes a short address", () => {
    const filters = readFilters({ city: "Köln", page: "2" });
    expect(jobsUrl(filters)).toBe("/jobs?city=K%C3%B6ln&page=2");
    expect(jobsUrl({ ...filters, city: undefined, page: 1 })).toBe("/jobs");
    expect(activeFilters(filters)).toEqual(["city"]);
  });
});

describe("htmlToBlocks", () => {
  it("keeps headings, paragraphs and lists", () => {
    expect(
      htmlToBlocks("<h2>Tasks</h2><p>You &amp; me<br>Team</p><ul><li><p>A</p></li><li>B</li></ul>"),
    ).toEqual([
      { type: "heading", text: "Tasks" },
      { type: "paragraph", text: "You & me" },
      { type: "paragraph", text: "Team" },
      { type: "list", items: ["A", "B"] },
    ]);
  });
  it("drops scripts, styles and comments", () => {
    expect(
      htmlToBlocks('<!-- x --><script>bad()</script><style>p{}</style><p onclick="bad()">Hi</p>'),
    ).toEqual([{ type: "paragraph", text: "Hi" }]);
  });
});

describe("pasted jobs", () => {
  const input = pastedJobSchema.parse({
    title: "Werkstudent Backend",
    company: "Beispiel GmbH",
    location: "Munich",
    url: "https://example.com/job/1",
    description: "Python <b>and</b> SQL\nup to 20 hours per week\n\nGerman is a plus",
  });

  it("reads the facts and keeps the text as you pasted it", async () => {
    const { id, isNew } = await addPastedJob(database.db, input);
    const saved = await getJob(database.db, id);

    expect(isNew).toBe(true);
    expect(saved?.job).toMatchObject({
      source: "manual", city: "München", maxHours: 20, germanLevel: "none",
      skills: ["Python", "SQL"],
    });
    expect(htmlToBlocks(saved!.job.descriptionHtml)[0]).toEqual({
      type: "paragraph", text: "Python <b>and</b> SQL",
    });
  });

  it("does not add the same job twice", async () => {
    const first = await addPastedJob(database.db, input);
    const second = await addPastedJob(database.db, input);
    expect(second).toEqual({ id: first.id, isNew: false });
    expect(await database.db.$count(jobs)).toBe(1);
  });

  it("refuses empty fields and unsafe links", () => {
    const check = (change: object) => pastedJobSchema.safeParse({ ...input, location: "", ...change }).success;
    expect(check({ url: "" })).toBe(true);
    expect(check({ url: "javascript:alert(1)" })).toBe(false);
    expect(check({ url: "http://example.com" })).toBe(false);
    expect(check({ url: "", title: " " })).toBe(false);
  });
});

describe("companies", () => {
  it("adds the starter list once", async () => {
    const added = await addStarterCompanies(database.db);
    expect(added).toBeGreaterThan(10);
    expect(await addStarterCompanies(database.db)).toBe(0);
    expect(await listCompanies(database.db)).toHaveLength(added);
  });

  it("keeps jobs and their status when you remove the company", async () => {
    await addCompany(database.db, { name: "Beispiel", system: "lever", slug: "beispiel" });
    const [{ company }] = await listCompanies(database.db);
    const { id } = await addPastedJob(database.db, pastedJobSchema.parse({
      title: "A", company: "Beispiel", location: "", url: "", description: "Text",
    }));
    await database.db.update(jobs).set({ companyId: company.id });
    await setStatus(database.db, id, "applied");
    expect((await listCompanies(database.db))[0].openJobs).toBe(1);

    await removeCompany(database.db, company.id);
    expect((await getJob(database.db, id))?.application?.status).toBe("applied");
  });
});

describe("compareCities", () => {
  const job = { city: "Berlin", companyName: "A", germanLevel: null, skills: ["React"] };

  it("counts jobs, companies, German and skills", () => {
    const stats = compareCities([
      job,
      { ...job, companyName: "B", germanLevel: "none", skills: ["React", "SQL"] },
      { ...job, germanLevel: "B2", skills: [] },
      { ...job, city: "Bonn" },
      { ...job, city: null },
    ]);
    expect(stats.map((row) => row.city)).toEqual(["Berlin", "Bonn"]);
    expect(stats[0]).toEqual({
      city: "Berlin", jobs: 3, companies: 2, noGermanPercent: 33, unknownGermanPercent: 33,
      topSkills: [{ name: "React", jobs: 2 }, { name: "SQL", jobs: 1 }],
    });
  });

  it("works without any jobs", async () => {
    expect(await getCityComparison(database.db)).toMatchObject({ cities: [], total: 0, from: null });
  });
});

describe("settings", () => {
  const form = {
    germanLevel: "B1", englishLevel: "", cities: "Munich, berlin , ,Munich", maxHours: "20",
    acceptRemote: "on", degree: "", expectedGraduation: "2028-09-30", enrolledFrom: "",
  };

  it("saves the form", async () => {
    await saveProfile(database.db, profileSchema.parse(form));
    expect(await getProfile(database.db)).toMatchObject({
      germanLevel: "B1", englishLevel: null, cities: ["München", "Berlin"], maxHours: 20,
      acceptRemote: true, expectedGraduation: "2028-09-30", enrolledFrom: null,
    });
    const { acceptRemote: _off, ...withoutRemote } = form;
    expect(profileSchema.parse(withoutRemote).acceptRemote).toBe(false);
  });

  it("refuses wrong hours", () => {
    expect(profileSchema.safeParse({ ...form, maxHours: "" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...form, maxHours: "100" }).success).toBe(false);
  });

  it("exports and deletes everything", async () => {
    await getProfile(database.db);
    await addStarterCompanies(database.db);
    const { id } = await addPastedJob(database.db, pastedJobSchema.parse({
      title: "A", company: "B", location: "", url: "", description: "Text",
    }));
    await setStatus(database.db, id, "saved");

    const data = await exportData(database.db);
    expect(data.jobs).toHaveLength(1);
    expect(data.applicationEvents).toHaveLength(1);

    await deleteAllData(database.db);
    for (const table of [jobs, applications, companies, profile]) {
      expect(await database.db.$count(table)).toBe(0);
    }
  });
});

it("says how old a post is", () => {
  const now = new Date("2026-12-31T00:30:00+01:00");
  const age = (date: string) => formatAge(new Date(date), now);
  expect(age("2026-12-31T00:10:00+01:00")).toBe("today");
  expect(age("2026-12-30T23:50:00+01:00")).toBe("yesterday");
  expect(age("2026-12-27T12:00:00Z")).toBe("4 days ago");
  expect(age("2026-12-10T12:00:00Z")).toBe("3 weeks ago");
  expect(age("2026-09-01T12:00:00Z")).toBe("3 months ago");
  expect(age("2027-01-02T12:00:00Z")).toBe("today");
});
