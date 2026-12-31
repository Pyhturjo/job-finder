import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { openPglite, type OpenDatabase } from "@/db/client";
import { fetchRuns, jobs } from "@/db/schema";
import { type Http, HttpError } from "@/lib/sources/http";
import { fetchAdzuna, fetchArbeitsagentur } from "@/server/fetch-jobs";
import adzuna from "./fixtures/adzuna-page.json";
import agency from "./fixtures/arbeitsagentur-search.json";

let database: OpenDatabase;
beforeAll(async () => {
  database = await openPglite();
});
beforeEach(async () => {
  await database.db.delete(jobs);
  await database.db.delete(fetchRuns);
});
afterAll(() => database.close());

const makeHttp = (getJson: Http["getJson"]): Http => ({
  getJson,
  getText: () => Promise.reject(new Error("Not used")),
});

type List = { ergebnisliste: unknown[]; maxErgebnisse: number };
const goodItems = agency.ergebnisliste.slice(0, 3);
const goodList: List = { ergebnisliste: goodItems, maxErgebnisse: 3 };
const noList: List = { ergebnisliste: [], maxErgebnisse: 0 };

// Runs the real code with our own lists and counts the loaded job texts.
async function fetchAgency(list: List, maxDetails?: number, text: unknown = "Bis 20 Stunden pro Woche.") {
  let details = 0;
  const result = await fetchArbeitsagentur(
    database.db,
    makeHttp(async (url) => {
      if (!url.includes("/jobdetails/")) return list;
      details += 1;
      return { stellenangebotsBeschreibung: text };
    }),
    maxDetails,
  );
  return { ...result, details };
}

it("loads the text only for student software jobs", async () => {
  expect(await fetchAgency(goodList)).toMatchObject({
    found: 3, new: 2, updated: 0, skipped: 0, waiting: 0, details: 2, error: null,
  });
  const [job] = await database.db
    .select()
    .from(jobs)
    .where(eq(jobs.externalId, "10001-1000000001-S"));
  expect(job).toMatchObject({
    source: "arbeitsagentur", city: "Nürnberg", jobKind: "student", isSoftware: true, maxHours: 20,
  });
});

it("does not load the text again until the job changes", async () => {
  await fetchAgency(goodList);
  expect(await fetchAgency(goodList)).toMatchObject({ new: 0, updated: 2, details: 0 });

  const changed = goodItems.map((item, index) =>
    index === 0 ? { ...item, aenderungsdatum: "2099-01-01T00:00:00" } : item,
  );
  expect(await fetchAgency({ ...goodList, ergebnisliste: changed })).toMatchObject({
    new: 0, updated: 2, details: 1,
  });
});

it("leaves the rest for the next run", async () => {
  expect(await fetchAgency(goodList, 1)).toMatchObject({ new: 1, waiting: 1 });
  const [first] = await database.db.select().from(jobs);
  expect(first.externalId).toBe("10001-1000000003-S"); // the newest
  expect(await fetchAgency(goodList, 1)).toMatchObject({ new: 1, updated: 1, waiting: 0 });
});

it("closes a job after it is missing twice", async () => {
  const closed = async () => (await database.db.select().from(jobs)).filter((job) => job.closedAt);
  await fetchAgency(goodList);
  await fetchAgency(noList);
  expect(await closed()).toHaveLength(0);
  await fetchAgency(noList);
  expect(await closed()).toHaveLength(2);

  await fetchAgency(goodList);
  expect(await closed()).toHaveLength(0);
});

it("skips a job without a text and carries on", async () => {
  expect(await fetchAgency(goodList, undefined, null)).toMatchObject({
    new: 0, skipped: 2, error: null,
  });
});

const key = { id: "id", key: "secret" };

it("saves Adzuna jobs", async () => {
  const result = await fetchAdzuna(database.db, key, makeHttp(async () => adzuna));
  expect(result).toMatchObject({ new: 1, error: null });
  const [job] = await database.db.select().from(jobs);
  expect(job).toMatchObject({
    source: "adzuna", city: "Berlin", jobKind: "student", isSoftware: true, maxHours: 20,
  });
});

it("explains a wrong Adzuna key and does not show it", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const result = await fetchAdzuna(
    database.db,
    key,
    makeHttp(async () => {
      throw new HttpError(401);
    }),
  );
  expect(result.error).toContain("did not accept your key");
  expect(JSON.stringify([result, String(log.mock.calls)])).not.toContain("secret");
});
