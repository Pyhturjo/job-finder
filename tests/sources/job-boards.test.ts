import { describe, expect, it } from "vitest";
import { sourceRank } from "@/lib/parse/duplicates";
import { htmlToText } from "@/lib/parse/html";
import {
  agencyJobUrl, agencySearchUrl, readAgencyJob, readAgencySearch,
} from "@/lib/sources/arbeitsagentur";
import { createHttp } from "@/lib/sources/http";
import { textToHtml } from "@/lib/sources/plain-text";
import { readStudentJobsPage, studentJobsUrl } from "@/lib/sources/workingstudentjobs";
import { readGithubList } from "@/lib/sources/github-list";
import githubList from "../fixtures/github-list.json";
import studentJobs from "../fixtures/workingstudentjobs-page.json";
import agency from "../fixtures/arbeitsagentur-search.json";

describe("textToHtml", () => {
  it("turns the marks into simple HTML", () => {
    const html = textToHtml("## Aufgaben\n\n- **Python** \\& mehr\n* SQL\n\n*Los* geht's\\nHeute");
    expect(html).toContain("<h3>Aufgaben</h3>");
    expect(html).toContain("<ul><li>Python &amp; mehr</li>\n<li>SQL</li></ul>");
    expect(html).toContain("<p>Los geht's</p>\n<p>Heute</p>");
  });

  it("keeps < and > as text", () => {
    expect(textToHtml("C < D <script>x</script>")).toBe(
      "<p>C &lt; D &lt;script&gt;x&lt;/script&gt;</p>",
    );
  });

  it("leaves real HTML alone", () => {
    expect(textToHtml("<p>Hallo **du**</p>")).toBe("<p>Hallo **du**</p>");
  });
});

describe("Arbeitsagentur", () => {
  const page = readAgencySearch(agency);

  it("reads the list and counts broken jobs", () => {
    expect(page).toMatchObject({ broken: 1, size: 4, total: 4 });
    expect(page.items).toHaveLength(3);
  });

  it("reads an empty list", () => {
    expect(readAgencySearch({ maxErgebnisse: 0 })).toMatchObject({ items: [], total: 0 });
  });

  it("makes a job from the list and the details", () => {
    const text = { stellenangebotsBeschreibung: "**Aufgaben**\n\n- Python" };
    const job = readAgencyJob(page.items[0], text);
    expect(job).toMatchObject({
      source: "arbeitsagentur",
      company: "Beispiel Software GmbH",
      location: "Nürnberg, Mittelfranken",
      isInGermany: true,
      workplace: null,
      url: "https://www.arbeitsagentur.de/jobsuche/jobdetail/10001-1000000001-S",
      postedAt: new Date("2026-12-11"),
    });
    expect(htmlToText(job.descriptionHtml)).toBe("Aufgaben\n\n• Python");
    expect(readAgencyJob(page.items[2], text)).toMatchObject({
      company: "Company not stated",
      location: "Kiel / Hamburg",
    });
  });

  it("builds safe addresses", () => {
    expect(agencySearchUrl("Working Student", 2)).toContain("was=Working+Student&page=2&size=100");
    expect(agencyJobUrl("10001-1-S")).toMatch(/\/jobdetails\/MTAwMDEtMS1T$/);
  });
});

describe("workingstudentjobs.de", () => {
  const page = readStudentJobsPage(studentJobs);

  it("reads the facts and leaves out a job with an unsafe link", () => {
    expect(page.broken).toBe(1);
    expect(page.jobs[0]).toMatchObject({
      source: "workingstudentjobs", company: "Beispiel GmbH", location: "Munich", workplace: "remote",
      minHours: 15, maxHours: 20, url: "https://www.workingstudentjobs.de/apply/a1?ref=job-finder",
      known: { german: { level: "C1", source: "stated" }, needsEnrolment: true },
    });
    expect(page.jobs[0].descriptionHtml).toContain("Skills: Python, PostgreSQL, &lt;b&gt;x&lt;/b&gt;");
    expect(page.jobs[0].descriptionHtml).toContain("Duration: 6 months");
  });

  it("does not count a thesis as a working student job", () => {
    expect(page.jobs[1]).toMatchObject({
      employmentType: null, workplace: "hybrid", company: "Company not stated",
      known: { german: { level: "none", source: "stated" }, needsEnrolment: null },
    });
  });

  it.each<[unknown, string, string | null, string]>([
    ["required", "good", "B1", "B1"],
    ["required", "good", null, "B2"],
    ["required", "basic", null, "A2"],
  ])("German %s, %s, %s", (german, level, cefr, expected) => {
    const [job] = studentJobs.data;
    const details = { ...job.details, german_level: { level, cefr } };
    const { jobs } = readStudentJobsPage({
      ...studentJobs, data: [{ ...job, languages: { german }, details }],
    });
    expect(jobs[0].known?.german).toEqual({ level: expected, source: "stated" });
  });

  it("guesses B2 when German is needed but no level is given", () => {
    const { jobs } = readStudentJobsPage({
      ...studentJobs, data: [{ ...studentJobs.data[0], details: null }],
    });
    expect(jobs[0].known?.german).toEqual({ level: "B2", source: "guessed" });
  });

  it("does not trust its word for on-site", () => {
    const { jobs } = readStudentJobsPage({
      ...studentJobs, data: [{ ...studentJobs.data[0], working_mode: "onsite" }],
    });
    expect(jobs[0].workplace).toBeNull();
  });

  it("only asks the real website for the next page", () => {
    expect(page.next).toBe("abc");
    const url = new URL(studentJobsUrl(page.next));
    expect(url.origin).toBe("https://www.workingstudentjobs.de");
    expect(url.searchParams.get("cursor")).toBe("abc");
  });

  it("comes last when two sources have the same job", () => {
    expect(sourceRank("personio")).toBeLessThan(sourceRank("arbeitsagentur"));
    expect(sourceRank("arbeitsagentur")).toBeLessThan(sourceRank("workingstudentjobs"));
  });
});

it("reads the job list on GitHub", () => {
  const feed = readGithubList(githubList);
  expect(feed.broken).toBe(1); // a link without https
  expect(feed.jobs[0]).toMatchObject({
    company: "Beispiel GmbH", location: "Hamburg", isInGermany: true, workplace: "remote",
    employmentType: "working student", postedAt: new Date("2026-12-20T00:00:00Z"),
  });
  expect(feed.jobs[1]).toMatchObject({ isInGermany: false, workplace: null, postedAt: null });
});
