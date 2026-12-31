import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import HomePage from "@/app/page";

it("shows the app name and the build progress", () => {
  const html = renderToStaticMarkup(<HomePage />);

  expect(html).toContain("Job Finder");
  expect(html).toContain("Building Version 1");
});
