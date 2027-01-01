import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asc, eq } from "drizzle-orm";
import { type OpenDatabase, openPglite, openPostgres } from "@/db/client";
import { buildDatabaseUrl, explainProblem } from "@/db/online-url";
import { applicationEvents, applications, companies, cvItems, jobs, profile } from "@/db/schema";
import { copyAllData, findOpenTables, hasData } from "@/server/copy-data";

const address = "postgresql://postgres.abc:[YOUR-PASSWORD]@aws-0-eu-central-1.pooler.supabase.com:6543/postgres";

const sampleJob = {
  source: "arbeitnow",
  title: "Werkstudent Softwareentwicklung (m/w/d)",
  companyName: "Example GmbH",
  descriptionHtml: "<p>Hallo Köln</p>",
  descriptionText: "Hallo Köln",
  jobKind: "student",
  isSoftware: true,
} as const;

describe("the address of the online database", () => {
  it("puts in a password with special signs", () => {
    const url = new URL(buildDatabaseUrl(address, "a#b@c/d:e%f?"));
    expect(decodeURIComponent(url.password)).toBe("a#b@c/d:e%f?");
    expect(url.host).toBe("aws-0-eu-central-1.pooler.supabase.com:6543");
    expect(url.username).toBe("postgres.abc");
  });

  it("explains a wrong address without repeating it", () => {
    expect(() => buildDatabaseUrl(address)).toThrow("DATABASE_PASSWORD is empty");
    expect(() => buildDatabaseUrl("postgresql://postgres:secret@db.abc.supabase.co:5432/postgres")).toThrow("direct connection");
    for (const wrong of ["secret", "https://abc.supabase.co"]) {
      expect(() => buildDatabaseUrl(wrong, "secret")).toThrow(/^DATABASE_URL is not right/);
    }
  });

  it("explains why it does not open", () => {
    const wrong = Object.assign(new Error("password authentication failed"), { code: "28P01" });
    expect(explainProblem(new Error("Failed query", { cause: wrong }))).toContain("password is not right");
    expect(explainProblem(new Error("something else"))).toBeNull();
  });
});

describe("copying the data", () => {
  let from: OpenDatabase;
  let to: OpenDatabase;

  beforeAll(async () => {
    from = await openPglite();
    // With TEST_DATABASE_URL, the same test runs on a real, empty PostgreSQL server.
    const url = process.env.TEST_DATABASE_URL;
    to = url ? await openPostgres(url) : await openPglite();
  });
  afterAll(() => Promise.all([from.close(), to.close()]));

  it("protects every table", async () => {
    expect(await findOpenTables(to.db)).toEqual([]);
  });

  it("keeps every row, its number and its links", async () => {
    await from.db.insert(profile).values({ maxHours: 15, cities: ["Köln"] });
    await from.db.insert(companies).values([
      { name: "Gone", system: "lever", slug: "gone" },
      { name: "Example GmbH", system: "lever", slug: "example" },
    ]);
    await from.db.delete(companies).where(eq(companies.name, "Gone"));
    const many = Array.from({ length: 450 }, (_, n) => ({ ...sampleJob, externalId: `job-${n}` }));
    await from.db.insert(jobs).values(many);
    // The first job is a copy of the last one.
    await from.db.update(jobs).set({ mainJobId: 450 }).where(eq(jobs.id, 1));
    const [application] = await from.db.insert(applications).values({ jobId: 7 }).returning();
    await from.db.insert(applicationEvents).values({ applicationId: application.id, toStatus: "applied" });
    // Opening a page online makes a row with empty settings.
    await to.db.insert(profile).values({});
    expect(await hasData(to.db)).toBe(false);

    expect(await copyAllData(from.db, to.db)).toBe(454);

    expect(await hasData(to.db)).toBe(true);
    for (const table of [jobs, companies, applications, applicationEvents, cvItems]) {
      const read = (db: typeof to.db) => db.select().from(table as typeof companies).orderBy(asc(table.id));
      expect(await read(to.db)).toEqual(await read(from.db));
    }
    expect(await to.db.select().from(profile)).toEqual(await from.db.select().from(profile));
    const [next] = await to.db.insert(companies).values({ name: "New", system: "lever", slug: "new" }).returning();
    expect(next.id).toBe(3);
  });

  it("changes nothing when a row does not fit", async () => {
    const before = await to.db.$count(jobs);
    await expect(copyAllData(from.db, to.db)).rejects.toThrow();
    expect(await to.db.$count(jobs)).toBe(before);
    expect(await to.db.select().from(profile)).toHaveLength(1);
  });
});
