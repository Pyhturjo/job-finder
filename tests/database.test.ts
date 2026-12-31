import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDatabase, openPglite, type OpenDatabase } from "@/db/client";
import { applicationEvents, applications, jobs, profile } from "@/db/schema";
import { countJobs } from "@/server/jobs";

const sampleJob = {
  source: "arbeitnow",
  externalId: "job-1",
  title: "Werkstudent Softwareentwicklung",
  companyName: "Example GmbH",
  descriptionHtml: "<p>Hello</p>",
  descriptionText: "Hello",
  jobKind: "student",
  isSoftware: true,
} as const;

describe("tables", () => {
  let database: OpenDatabase;

  beforeAll(async () => {
    database = await openPglite();
  });
  beforeEach(async () => {
    await database.db.delete(jobs);
    await database.db.delete(profile);
  });
  afterAll(() => database.close());

  it("saves a job and marks missing facts as unknown", async () => {
    const [job] = await database.db.insert(jobs).values(sampleJob).returning();

    expect(job.minHours).toBeNull();
    expect(job.workplace).toBeNull();
    expect(job.germanSource).toBe("unknown");
    expect(job.skills).toEqual([]);
    expect(await database.db.$count(jobs)).toBe(1);
  });

  it("counts student software jobs apart from the others", async () => {
    await database.db.insert(jobs).values([
      sampleJob,
      { ...sampleJob, externalId: "job-2", isSoftware: false },
      { ...sampleJob, externalId: "job-3", jobKind: "full_time" },
    ]);

    expect(await countJobs(database.db)).toEqual({ all: 3, student: 2, studentSoftware: 1 });
  });

  it("refuses to save the same job twice", async () => {
    await database.db.insert(jobs).values(sampleJob);

    await expect(database.db.insert(jobs).values(sampleJob)).rejects.toThrow();
    expect(await database.db.$count(jobs)).toBe(1);
  });

  it("allows the same job number from another company", async () => {
    await database.db.insert(jobs).values(sampleJob);
    await database.db
      .insert(jobs)
      .values({ ...sampleJob, companyName: "Other GmbH" });

    expect(await database.db.$count(jobs)).toBe(2);
  });

  it("allows only one application per job, starting as new", async () => {
    const [job] = await database.db.insert(jobs).values(sampleJob).returning();
    const [application] = await database.db
      .insert(applications)
      .values({ jobId: job.id })
      .returning();

    expect(application.status).toBe("new");
    await expect(
      database.db.insert(applications).values({ jobId: job.id }),
    ).rejects.toThrow();
  });

  it("deletes the application and its history with the job", async () => {
    const [job] = await database.db.insert(jobs).values(sampleJob).returning();
    const [application] = await database.db
      .insert(applications)
      .values({ jobId: job.id })
      .returning();
    await database.db
      .insert(applicationEvents)
      .values({ applicationId: application.id, toStatus: "new" });

    await database.db.delete(jobs).where(eq(jobs.id, job.id));

    expect(await database.db.$count(applications)).toBe(0);
    expect(await database.db.$count(applicationEvents)).toBe(0);
  });

  it("has one profile row with the starting settings", async () => {
    const [settings] = await database.db.insert(profile).values({}).returning();

    expect(settings).toMatchObject({
      mode: "student",
      maxHours: 20,
      cities: [],
      germanLevel: null,
    });
    await expect(
      database.db.insert(profile).values({ id: 2 }),
    ).rejects.toThrow();
  });
});

it("uses a local folder when DATABASE_URL is empty, and keeps the data", async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "job-finder-"));

  try {
    const first = await openDatabase("", folder);
    await first.db.insert(jobs).values(sampleJob);
    await first.close();

    const second = await openDatabase("", folder);
    expect(await countJobs(second.db)).toEqual({ all: 1, student: 1, studentSoftware: 1 });
    await second.close();
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
