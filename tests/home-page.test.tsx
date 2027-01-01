import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { FetchSummary } from "@/components/fetch-summary";

// These tests are about the page only, so they use stand-ins for the parts
// that need the database.
vi.mock("@/components/database-status", () => ({
  DatabaseStatus: () => <p>12 student software jobs</p>,
}));
vi.mock("@/components/home-lists", () => ({
  NewestJobs: () => <p>Newest jobs</p>,
  MyApplications: () => <p>My applications</p>,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }), usePathname: () => "/" }));
vi.mock("@/server/auth", () => ({ requireLogin: async () => {} }));
vi.mock("@/app/actions", () => ({ fetchJobs: async () => {}, fetchJobsIfDue: async () => {} }));

it("shows the number of jobs and the fetch button", async () => {
  const html = renderToStaticMarkup(await HomePage());

  expect(html).toContain("12 student software jobs");
  expect(html).toContain("Fetch jobs");
});

it("adds up all sources and names the ones with a problem", () => {
  const good = {
    name: "Arbeitnow", found: 300, new: 80, updated: 20, skipped: 200, outsideGermany: 197, waiting: 0,
    error: null,
  };
  const broken = {
    name: "Example", found: 1, new: 1, updated: 0, skipped: 0, outsideGermany: 0, waiting: 12,
    error: "No internet",
  };
  const html = renderToStaticMarkup(<FetchSummary results={[good, broken]} />);

  expect(html).toContain("Example: No internet");
  expect(html).not.toContain("Arbeitnow:");
  expect(html).toContain("12 more jobs are waiting");
  for (const total of [301, 81, 20, 197, 3]) expect(html).toContain(`>${total}<`);
});
