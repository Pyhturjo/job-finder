import { describe, expect, it } from "vitest";
import { sourceRank } from "@/lib/parse/duplicates";
import { htmlToText } from "@/lib/parse/html";
import { adzunaUrl, readAdzunaKey, readAdzunaPage } from "@/lib/sources/adzuna";
import {
  agencyJobUrl, agencySearchUrl, readAgencyJob, readAgencySearch,
} from "@/lib/sources/arbeitsagentur";
import { createHttp } from "@/lib/sources/http";
import { textToHtml } from "@/lib/sources/plain-text";
import adzuna from "../fixtures/adzuna-page.json";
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
      isRemote: null,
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

describe("Adzuna", () => {
  it("reads good jobs and refuses links that are not https", () => {
    const page = readAdzunaPage(adzuna);
    expect(page).toMatchObject({ broken: 1, size: 2 });
    expect(page.jobs[0]).toMatchObject({
      externalId: "5000000001",
      title: "Werkstudent Softwareentwicklung (m/w/d)",
      company: "Beispiel Software GmbH",
      location: "Berlin, Deutschland",
      employmentType: "part_time",
    });
  });

  it("is off until both parts of the key are there", () => {
    expect(readAdzunaKey({})).toBeNull();
    expect(readAdzunaKey({ ADZUNA_APP_ID: "a", ADZUNA_APP_KEY: " " })).toBeNull();
    expect(readAdzunaKey({ ADZUNA_APP_ID: " a ", ADZUNA_APP_KEY: "b" })).toEqual({ id: "a", key: "b" });
  });

  it("puts the search in the address", () => {
    const url = adzunaUrl({ id: "a", key: "b" }, "working student", 2);
    expect(url).toContain("/jobs/de/search/2?app_id=a&app_key=b&title_only=working+student");
  });

  it("shows the Adzuna copy of a job last", () => {
    expect(sourceRank("personio")).toBeLessThan(sourceRank("arbeitsagentur"));
    expect(sourceRank("arbeitsagentur")).toBeLessThan(sourceRank("adzuna"));
  });
});

it("sends the headers of a source", async () => {
  let sent: unknown;
  const { getJson } = createHttp(async (_url, options) => {
    sent = options?.headers;
    return Response.json({});
  });
  await getJson("https://example.com", { headers: { "X-API-Key": "public" } });
  expect(sent).toEqual({ "X-API-Key": "public" });
});
