import { expect, it } from "vitest";
import { guessPastedJob } from "@/lib/guess-pasted-job";
import { searchLinks } from "@/lib/search-links";

it("fills the search on LinkedIn and Indeed", () => {
  expect(searchLinks("Werkstudent React", "München").map(({ url }) => url)).toEqual([
    "https://www.linkedin.com/jobs/search/?keywords=Werkstudent+React&location=M%C3%BCnchen%2C+Germany",
    "https://de.indeed.com/jobs?q=Werkstudent+React&l=M%C3%BCnchen",
  ]);
  expect(searchLinks("a", "")[0].url).toContain("location=Germany");
});

it("finds the title, company and city in a copied post", () => {
  expect(
    guessPastedJob("Werkstudent Backend (m/w/d)\nBeispiel GmbH\n10115 Berlin\nDeine Aufgaben\nDu ..."),
  ).toEqual({ title: "Werkstudent Backend (m/w/d)", company: "Beispiel GmbH", location: "10115 Berlin" });

  expect(
    guessPastedJob(
      "Beispiel GmbH\n\nWorking Student Software\n\nMunich, Bavaria, Germany · 2 weeks ago · 50 applicants\n",
    ),
  ).toEqual({
    title: "Working Student Software", company: "Beispiel GmbH", location: "Munich, Bavaria, Germany",
  });
});

it("leaves the fields empty when it is not sure", () => {
  expect(guessPastedJob("Hello.\nThis is a text about nothing.")).toEqual({
    title: "", company: "", location: "",
  });
});
