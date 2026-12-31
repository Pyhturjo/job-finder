import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { htmlToText } from "@/lib/parse/html";
import { readAshby } from "@/lib/sources/ashby";
import { loaders, nameFromSlug, readCareersLink } from "@/lib/sources/companies";
import { readGreenhouse } from "@/lib/sources/greenhouse";
import { type Http, HttpError } from "@/lib/sources/http";
import { readLever } from "@/lib/sources/lever";
import { mergeLanguages, readPersonioXml } from "@/lib/sources/personio";
import { readRecruitee } from "@/lib/sources/recruitee";
import ashby from "../fixtures/ashby.json";
import greenhouse from "../fixtures/greenhouse.json";
import lever from "../fixtures/lever.json";
import recruitee from "../fixtures/recruitee.json";

const xml = (language: string) =>
  readFileSync(new URL(`../fixtures/personio-${language}.xml`, import.meta.url), "utf8");
const page = "https://beispiel.jobs.personio.de";

describe("Personio", () => {
  const english = readPersonioXml(xml("en"), "Beispiel", page);
  const german = readPersonioXml(xml("de"), "Beispiel", page);

  it("reads the fields and counts broken jobs", () => {
    expect(english.broken).toBe(1);
    expect(english.jobs[0]).toMatchObject({
      externalId: "2313168",
      location: "München | Berlin",
      employmentType: "working_student, part-time",
      postedAt: new Date("2026-08-26T17:06:29Z"),
    });
    expect(english.jobs[1].url).toBe("https://beispiel.jobs.personio.de/job/2757677");
    expect(htmlToText(english.jobs[1].descriptionHtml)).toContain("Your tasks\n\n• Books & numbers");
  });

  it("uses the language that has a text", () => {
    const merged = mergeLanguages(english, german);
    expect(merged.jobs).toHaveLength(2);
    const student = merged.jobs.find((job) => job.externalId === "2313168");
    expect(student?.descriptionHtml).toContain("Backend mit Python");
  });

  it("reads an empty job list, and refuses a page that is not a job list", () => {
    expect(readPersonioXml("<workzag-jobs></workzag-jobs>", "Beispiel", page).jobs).toEqual([]);
    expect(() => readPersonioXml("<html><p>Hello</p></html>", "Beispiel", page)).toThrow();
  });

  it("tries the .com address when the .de address does not exist", async () => {
    const urls: string[] = [];
    const http: Http = {
      getJson: () => Promise.reject(new Error("Not used")),
      getText: async (url) => {
        urls.push(url);
        if (url.includes(".personio.de")) throw new HttpError(404);
        return xml("en");
      },
    };
    await loaders.personio("beispiel", "Beispiel", http);
    expect(urls).toEqual([
      "https://beispiel.jobs.personio.de/xml?language=en",
      "https://beispiel.jobs.personio.com/xml?language=en",
      "https://beispiel.jobs.personio.com/xml?language=de",
    ]);
  });
});

it("Recruitee: reads hours, and finds the place in Germany", () => {
  const feed = readRecruitee(recruitee, "Beispiel");
  expect(feed.broken).toBe(1);
  expect(feed.jobs[0]).toMatchObject({
    location: "Berlin", isInGermany: true, workplace: "hybrid", minHours: 16, maxHours: 20,
    postedAt: new Date("2026-12-31T08:41:59Z"),
  });
  expect(feed.jobs[1]).toMatchObject({
    isInGermany: false, workplace: "onsite", minHours: null, maxHours: null,
  });
});

it("Greenhouse: turns the text back into HTML and reads the job type", () => {
  const feed = readGreenhouse(greenhouse, "Beispiel");
  expect(feed.broken).toBe(1);
  expect(feed.jobs[0]).toMatchObject({
    title: "Query Engine Developer", location: "Munich, Germany", employmentType: "Working Student",
  });
  expect(htmlToText(feed.jobs[0].descriptionHtml)).toBe("About you\n\n• You know C++ & SQL");
});

it("Lever: joins the parts of the post and reads the country", () => {
  const feed = readLever(lever, "Beispiel");
  expect(feed.broken).toBe(1);
  expect(feed.jobs[0]).toMatchObject({ isInGermany: true, workplace: "hybrid", location: "Munich" });
  expect(htmlToText(feed.jobs[0].descriptionHtml)).toBe(
    "Your role\n\nYour mission\n\n• Build reports with Python\n\nApply now",
  );
  expect(feed.jobs[1]).toMatchObject({ isInGermany: false, workplace: "onsite" });
});

it("Ashby: leaves out unlisted jobs and does not call hybrid jobs remote", () => {
  const feed = readAshby(ashby, "Beispiel");
  expect(feed).toMatchObject({ broken: 1, jobs: [{ title: "Frontend Intern" }] });
  expect(feed.jobs[0]).toMatchObject({
    location: "London | Berlin", isInGermany: true, workplace: "hybrid", employmentType: "Intern",
  });
});

describe("readCareersLink", () => {
  it.each([
    ["https://docuware.jobs.personio.de/job/123?language=de", "personio", "docuware"],
    ["barra-technologies.jobs.personio.com", "personio", "barra-technologies"],
    ["https://nexenio.recruitee.com/o/some-job", "recruitee", "nexenio"],
    ["https://boards.greenhouse.io/celonis/jobs/1", "greenhouse", "celonis"],
    ["https://job-boards.eu.greenhouse.io/celonis", "greenhouse", "celonis"],
    ["https://boards.greenhouse.io/embed/job_board?for=celonis", "greenhouse", "celonis"],
    ["https://boards-api.greenhouse.io/v1/boards/n26/jobs", "greenhouse", "n26"],
    ["https://jobs.lever.co/finn/abc", "lever", "finn"],
    ["https://jobs.ashbyhq.com/enpal", "ashby", "enpal"],
  ])("%s", (link, system, slug) => expect(readCareersLink(link)).toEqual({ system, slug }));

  it.each([
    "", "hello", "https://example.com/careers", "http://jobs.lever.co/finn",
    "https://jobs.lever.co/", "https://jobs.lever.co/..%2F..%2Fadmin",
    "https://jobs.lever.co.evil.com/finn", "https://recruitee.com", "javascript:alert(1)",
    "https://user@evil.com/jobs.lever.co/finn",
  ])("refuses %s", (link) => expect(readCareersLink(link)).toBeNull());
});

it("makes a name from the link", () => {
  expect(nameFromSlug("isar-aerospace")).toBe("Isar Aerospace");
});
