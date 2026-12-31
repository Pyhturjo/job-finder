import { describe, expect, it } from "vitest";
import {
  careersPage, type CompanyAddress, loaders, readCareersLink,
} from "@/lib/sources/companies";
import type { Http } from "@/lib/sources/http";

const makeHttp = (getJson: Http["getJson"]): Http => ({
  getJson, getText: () => Promise.reject(new Error("Not used")),
});

describe("SmartRecruiters", () => {
  const details = {
    id: "1",
    name: "Werkstudent Softwareentwicklung",
    postingUrl: "https://jobs.smartrecruiters.com/Beispiel/1-werkstudent",
    releasedDate: "2026-12-01T10:00:00.000Z",
    location: { city: "Reutlingen", country: "de", remote: false },
    typeOfEmployment: { label: "Part-time" },
    jobAd: { sections: { jobDescription: { title: "Aufgaben", text: "<p>Python</p>" } } },
  };

  it("loads the text of student software jobs only", async () => {
    const urls: string[] = [];
    const feed = await loaders.smartrecruiters("Beispiel", "Beispiel AG", makeHttp(async (url) => {
      urls.push(url);
      if (!url.includes("?")) return details;
      return {
        totalFound: 3,
        content: [
          { id: "1", name: "Werkstudent Softwareentwicklung" },
          { id: "2", name: "Werkstudent Einkauf" },
          { id: "3", name: "Software Engineer" },
        ],
      };
    }));

    expect(urls).toHaveLength(3); // two searches and one job
    expect(feed.broken).toBe(0);
    expect(feed.jobs).toEqual([
      expect.objectContaining({
        source: "smartrecruiters", company: "Beispiel AG", location: "Reutlingen",
        isInGermany: true, workplace: null, descriptionHtml: "<h3>Aufgaben</h3><p>Python</p>",
        postedAt: new Date("2026-12-01T10:00:00Z"),
      }),
    ]);
  });
});

it.each<[string, CompanyAddress | null]>([
  ["https://jobs.smartrecruiters.com/BoschGroup/7440-werkstudent", { system: "smartrecruiters", slug: "BoschGroup" }],
  ["https://careers.smartrecruiters.com/BoschGroup", { system: "smartrecruiters", slug: "BoschGroup" }],
  ["https://evil.example/jobs.smartrecruiters.com/BoschGroup", null],
])("reads the careers link %s", (link, address) => {
  expect(readCareersLink(link)).toEqual(address);
  if (address) expect(readCareersLink(careersPage(address))).toEqual(address);
});
