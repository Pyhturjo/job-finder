import { describe, expect, it } from "vitest";
import {
  careersPage, type CompanyAddress, loaders, nameFromSlug, readCareersLink,
} from "@/lib/sources/companies";
import { createHttp, type Http, HttpError } from "@/lib/sources/http";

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
        isInGermany: true, isRemote: null, descriptionHtml: "<h3>Aufgaben</h3><p>Python</p>",
        postedAt: new Date("2026-12-01T10:00:00Z"),
      }),
    ]);
  });
});

describe("Workday", () => {
  const info = {
    id: "abc",
    title: "Working Student Data Analytics",
    jobDescription: "<p>SQL</p>",
    location: "Oberkochen",
    country: { descriptor: "Germany" },
    startDate: "2026-12-11",
    timeType: "Part time",
    externalUrl: "https://beispiel.wd3.myworkdayjobs.com/External/job/Oberkochen/A_1",
  };
  const load = (details: unknown, isGone = false) => {
    const calls: [string, unknown][] = [];
    const feed = loaders.workday("beispiel.wd3/External", "Beispiel", makeHttp(async (url, options) => {
      calls.push([url, options?.body]);
      if (options?.body) {
        return {
          total: 2,
          jobPostings: [
            { title: "Working Student Data Analytics", externalPath: "/job/Oberkochen/A_1" },
            {},
          ],
        };
      }
      if (isGone) throw new HttpError(404);
      return { jobPostingInfo: details };
    }));
    return feed.then((result) => ({ ...result, calls }));
  };

  it("searches, then loads each job", async () => {
    const { jobs, calls } = await load(info);
    expect(calls[0]).toEqual([
      "https://beispiel.wd3.myworkdayjobs.com/wday/cxs/beispiel/External/jobs",
      { appliedFacets: {}, limit: 20, offset: 0, searchText: "Werkstudent" },
    ]);
    expect(calls[2][0]).toBe(
      "https://beispiel.wd3.myworkdayjobs.com/wday/cxs/beispiel/External/job/Oberkochen/A_1",
    );
    expect(jobs).toEqual([
      expect.objectContaining({
        source: "workday", location: "Oberkochen", isInGermany: true, url: info.externalUrl,
        postedAt: new Date("2026-12-11"),
      }),
    ]);
  });

  it("sees jobs in other countries and jobs that are gone", async () => {
    const abroad = await load({ ...info, location: "Wien", country: { descriptor: "Austria" } });
    expect(abroad.jobs[0].isInGermany).toBe(false);
    expect(await load(info, true)).toMatchObject({ jobs: [], broken: 1 });
  });
});

it.each<[string, CompanyAddress | null]>([
  ["https://jobs.smartrecruiters.com/BoschGroup/7440-werkstudent", { system: "smartrecruiters", slug: "BoschGroup" }],
  ["https://careers.smartrecruiters.com/BoschGroup", { system: "smartrecruiters", slug: "BoschGroup" }],
  ["https://zeissgroup.wd3.myworkdayjobs.com/en-US/External/job/A/B_1", { system: "workday", slug: "zeissgroup.wd3/External" }],
  ["https://zeissgroup.wd3.myworkdayjobs.com/", null],
  ["https://evil.example/zeissgroup.wd3.myworkdayjobs.com/External", null],
])("reads the careers link %s", (link, address) => {
  expect(readCareersLink(link)).toEqual(address);
  if (address) expect(readCareersLink(careersPage(address))).toEqual(address);
});

it("makes a name from a Workday address", () => {
  expect(nameFromSlug("zeissgroup.wd3/External")).toBe("Zeissgroup");
});

it("sends a search as POST", async () => {
  let sent: RequestInit | undefined;
  const { getJson } = createHttp(async (_url, options) => {
    sent = options;
    return Response.json({});
  });
  await getJson("https://example.com", { body: { searchText: "a" } });
  expect(sent).toMatchObject({ method: "POST", body: '{"searchText":"a"}' });
  await getJson("https://example.com");
  expect(sent).toMatchObject({ method: "GET", body: undefined });
});
