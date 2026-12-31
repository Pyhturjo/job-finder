import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { FetchSummary } from "@/components/fetch-summary";

// This test is about the page only, so it uses stand-ins for the parts that
// need the database.
vi.mock("@/components/database-status", () => ({
  DatabaseStatus: () => <p>Jobs saved: 0</p>,
}));

vi.mock("@/app/actions", () => ({ fetchJobs: async () => null }));

it("shows the app name, the database status and the build progress", () => {
  const html = renderToStaticMarkup(<HomePage />);

  expect(html).toContain("Job Finder");
  expect(html).toContain("Jobs saved: 0");
  expect(html).toContain("Fetch jobs");
  expect(html).toContain("of 11 steps finished");
});

it("shows what a fetch did, also when it stopped early", () => {
  const html = renderToStaticMarkup(
    <FetchSummary
      result={{
        name: "Arbeitnow", found: 300, new: 80, updated: 20, skipped: 200, outsideGermany: 197,
        error: "No internet",
      }}
    />,
  );

  expect(html).toContain("No internet");
  expect(html).toContain(">80<");
  expect(html).toContain(">197<");
  expect(html).toContain(">3<");
});
