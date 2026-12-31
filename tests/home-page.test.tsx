import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import HomePage from "@/app/page";

// This test is about the page only, so it uses a stand-in for the database.
vi.mock("@/components/database-status", () => ({
  DatabaseStatus: () => <p>Jobs saved: 0</p>,
}));

it("shows the app name, the database status and the build progress", () => {
  const html = renderToStaticMarkup(<HomePage />);

  expect(html).toContain("Job Finder");
  expect(html).toContain("Jobs saved: 0");
  expect(html).toContain("of 11 steps finished");
});
