import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isAllowedEmail, readLoginSettings, safeNextPage } from "@/lib/login";

const full = {
  SUPABASE_URL: "https://abc.supabase.co/",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
  ALLOWED_EMAIL: " Mia@Example.com ",
};

describe("login settings", () => {
  it("is off only on your own computer with no setting at all", () => {
    expect(readLoginSettings({ NODE_ENV: "development" }).kind).toBe("off");
    for (const env of [
      {}, { NODE_ENV: "production" }, { NODE_ENV: "development", VERCEL: "1" },
      { NODE_ENV: "development", ALLOWED_EMAIL: "mia@example.com" },
    ]) {
      expect(readLoginSettings(env).kind).toBe("incomplete");
    }
  });

  it("names the setting that is missing or wrong", () => {
    const missing = (change: object) => readLoginSettings({ ...full, ...change });
    expect(missing({ ALLOWED_EMAIL: " " })).toEqual({ kind: "incomplete", missing: ["ALLOWED_EMAIL"] });
    expect(missing({ SUPABASE_URL: "http://abc.supabase.co" })).toMatchObject({ missing: ["SUPABASE_URL"] });
    expect(missing({ SUPABASE_PUBLISHABLE_KEY: "sb_secret_x" })).toMatchObject({
      missing: ["SUPABASE_PUBLISHABLE_KEY"],
    });
  });

  it("lets only the allowed email in", () => {
    expect(readLoginSettings(full)).toMatchObject({ kind: "on", url: "https://abc.supabase.co", email: "mia@example.com" });
    expect(isAllowedEmail("MIA@example.com", "mia@example.com")).toBe(true);
    for (const wrong of ["max@example.com", "", undefined, null, ["mia@example.com"]]) {
      expect(isAllowedEmail(wrong, "mia@example.com")).toBe(false);
    }
    expect(isAllowedEmail("", "")).toBe(false);
  });
});

it("goes only to pages of this app after the login", () => {
  expect(safeNextPage("/jobs?city=Berlin&page=2")).toBe("/jobs?city=Berlin&page=2");
  for (const bad of ["https://example.com", "//example.com", "/\\example.com", "/\t/example.com", "jobs", "/login", "/login?next=/login", undefined, ["/jobs"]]) {
    expect(safeNextPage(bad)).toBe("/");
  }
});

// Reads the code itself, so a new page or action without a check makes this fail.
describe("every door has a lock", () => {
  const read = (pattern: string) =>
    globSync(pattern, { cwd: "src" })
      .map((file) => file.replaceAll("\\", "/"))
      .filter((file) => !file.startsWith("app/login/"))
      .map((file) => [file, readFileSync(`src/${file}`, "utf8")] as const);

  it.each(read("app/**/page.tsx"))("page %s", (_file, code) => {
    expect(code).toMatch(/await (?:getPageDb|requireLogin)\(\)/);
  });

  it.each(read("app/**/route.ts"))("route %s", (_file, code) => {
    const handlers = code.match(/export (?:async function|const) (?:GET|POST|PUT|PATCH|DELETE)\b/g) ?? [];
    expect(handlers.length).toBeGreaterThan(0);
    expect(code.match(/= await refuseWithoutLogin\(\);\n\s*if \(refusal\) return refusal;/g)).toHaveLength(handlers.length);
  });

  const actions = globSync("**/*.{ts,tsx}", { cwd: "src" })
    .map((file) => [file.replaceAll("\\", "/"), readFileSync(`src/${file}`, "utf8")] as const)
    .filter(([file, code]) => /["']use server["']/.test(code) && !file.startsWith("app/login/"));
  it.each(actions)("actions in %s", (_file, code) => {
    const functions = code.split("export async function ").slice(1);
    expect(functions.length).toBeGreaterThan(0);
    for (const one of functions) {
      expect(one.split(/\{\r?\n/)[1], one.slice(0, 40)).toMatch(/^\s*await requireLogin\(\);/);
    }
  });
});
