import { describe, expect, it } from "vitest";
import { htmlToText } from "@/lib/parse/html";
import { readArbeitnowPage } from "@/lib/sources/arbeitnow";
import { createHttp, firstThatExists, HttpError } from "@/lib/sources/http";
import page from "../fixtures/arbeitnow-page.json";

describe("readArbeitnowPage", () => {
  const result = readArbeitnowPage(page);

  it("reads good jobs and counts broken ones", () => {
    expect(result.jobs).toHaveLength(3);
    expect(result.broken).toBe(1);
    expect(result.hasNext).toBe(true);
  });

  it("keeps the facts and does not trust remote = false", () => {
    expect(result.jobs[0]).toMatchObject({
      source: "arbeitnow",
      externalId: "werkstudent-softwareentwicklung-berlin-100001",
      company: "Beispiel Software GmbH",
      workplace: null,
      postedAt: new Date(1798714891 * 1000),
    });
    expect(result.jobs[1].workplace).toBe("remote");
  });

  it("repairs descriptions that have their tags written as text", () => {
    expect(htmlToText(result.jobs[1].descriptionHtml)).toContain("• Python & Postgres");
  });

  it("refuses links that are not https", () => {
    const bad = { ...page.data[0], url: "javascript:alert(1)" };
    expect(readArbeitnowPage({ ...page, data: [bad] })).toMatchObject({ jobs: [], broken: 1 });
  });

  it("stops when the answer has a different shape", () => {
    expect(() => readArbeitnowPage({ message: "Hello" })).toThrow();
  });
});

it("htmlToText removes scripts and keeps the lines", () => {
  expect(htmlToText("<p>A&nbsp;&amp; B</p><script>bad()</script><ul><li>C</li></ul>")).toBe(
    "A & B\n\n• C",
  );
});

describe("createHttp", () => {
  // Answers with these status codes, one after the other.
  function setup(...codes: number[]) {
    const pauses: number[] = [];
    let calls = 0;
    const { getJson } = createHttp(
      async () => Response.json({ ok: true }, { status: codes[calls++] }),
      async (ms) => void pauses.push(ms),
    );
    return { getJson, pauses, calls: () => calls };
  }

  it("waits one second between requests", async () => {
    const { getJson, pauses } = setup(200, 200);
    await getJson("https://example.com/1");
    await getJson("https://example.com/2");
    expect(pauses).toEqual([1000]);
  });

  it("tries again when the website is busy", async () => {
    const { getJson } = setup(503, 429, 200);
    expect(await getJson("https://example.com")).toEqual({ ok: true });
  });

  it("gives up after two more tries", async () => {
    const { getJson, calls } = setup(500, 500, 500, 200);
    await expect(getJson("https://example.com")).rejects.toThrow("500");
    expect(calls()).toBe(3);
  });

  it("does not try again when the page does not exist", async () => {
    const { getJson, calls } = setup(404, 200);
    await expect(getJson("https://example.com")).rejects.toThrow("404");
    expect(calls()).toBe(1);
  });
});

it("firstThatExists tries the next address only when a page is missing", async () => {
  const load = (status: number) => async (url: string) => {
    if (url === "a") throw new HttpError(status);
    return url;
  };
  expect(await firstThatExists(["a", "b"], load(404))).toBe("b");
  await expect(firstThatExists(["a", "b"], load(500))).rejects.toThrow("500");
});
