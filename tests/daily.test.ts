import { expect, it } from "vitest";
import { buildDatabaseUrl } from "@/db/online-url";
import { describeRun, hasFailed } from "@/server/daily";
import type { FetchResult } from "@/server/fetch-jobs";

const result = (name: string, error: string | null = null): FetchResult => ({
  name, found: 10, new: 2, updated: 8, skipped: 0, outsideGermany: 0, waiting: 0, error,
});
const boards = ["Arbeitnow", "Arbeitsagentur", "workingstudentjobs.de", "GitHub job list"];

it("describes a run without the names of the companies", () => {
  const lines = describeRun([
    ...boards.map((name) => result(name)), result("Secret GmbH"), result("Other AG", "No internet"),
  ]);
  expect(lines[0]).toBe("Arbeitnow: 10 jobs read, 2 new");
  expect(lines.at(-1)).toBe("2 companies: 20 jobs read, 4 new, 1 could not be read");
  expect(lines.join()).not.toContain("GmbH");
});

it("fails for a job board or for most companies, not for one company", () => {
  const good = boards.map((name) => result(name));
  const broken = (count: number) =>
    Array.from({ length: count }, (_, index) => result(`Company ${index}`, "No internet"));
  expect(hasFailed([...good, result("A"), ...broken(1)])).toBe(false);
  expect(hasFailed([...good, ...broken(5)])).toBe(true);
  expect(hasFailed([result("Arbeitnow", "No internet"), result("A"), result("B")])).toBe(true);
});

it("accepts database values with the ' signs of .env.local around them", () => {
  const address = "'postgresql://postgres.abc:[YOUR-PASSWORD]@pooler.supabase.com:6543/postgres'";
  expect(buildDatabaseUrl(address, "'pass'")).toBe(
    "postgresql://postgres.abc:pass@pooler.supabase.com:6543/postgres",
  );
});
