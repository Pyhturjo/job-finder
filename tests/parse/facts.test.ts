import { describe, expect, it } from "vitest";
import { parseJob } from "@/lib/parse";
import { readDeadline } from "@/lib/parse/deadline";
import { isSameJob, type JobIdentity } from "@/lib/parse/duplicates";
import { readCity, readIsInGermany, readWorkplace } from "@/lib/parse/place";
import { readSkills } from "@/lib/parse/skills";
import { readMinSemestersLeft, readNeedsEnrolment } from "@/lib/parse/student-rules";

describe("readSkills", () => {
  it.each<[string, string[]]>([
    ["Postgres and ReactJS with Node", ["Node.js", "PostgreSQL", "React"]],
    ["JavaScript", ["JavaScript"]],
    ["Java.", ["Java"]],
    ["Java, JavaScript", ["Java", "JavaScript"]],
    ["Golang", ["Go"]],
    ["Python, Go, SQL", ["Go", "Python", "SQL"]],
    ["Python and R", ["Python", "R"]],
    ["C/C++", ["C", "C++"]],
    ["C# and .NET", [".NET", "C#"]],
    // Normal words that only look like skills.
    ["Go to market, R&D, Vitamin C, plan C", []],
    ["Ready, set, Go, team", []],
    ["You excel at your work and enjoy the rest", []],
    ["We use Python in R&D and go fast", ["Python"]],
  ])("%s", (text, skills) => expect(readSkills(text)).toEqual(skills));
});

describe("readCity", () => {
  it.each<[string | null, string | null]>([
    ["Berlin", "Berlin"],
    ["Munich, Germany", "München"],
    ["80331 München", "München"],
    ["Germany, Cologne", "Köln"],
    ["Bavaria, Nuremberg", "Nürnberg"],
    ["Frankfurt", "Frankfurt am Main"],
    ["Garching bei München", "Garching bei München"],
    ["Berlijn, Berlijn, Duitsland", "Berlin"],
    ["Berlin Office", "Berlin"],
    ["Munich Hybrid (Example GmbH)", "München"],
    ["Hauptstraße 28-31, 10245 Berlin", "Berlin"],
    ["Hauptstraße 5, 82205 Gilching", "Gilching"],
    ["Germering / Germany", "Germering"],
    ["Saarbruecken", "Saarbrücken"],
    ["Café Glockenbach München, Bayern, Deutschland", "München"],
    ["Stuttgart & Remote", "Stuttgart"],
    ["33100, Nordrhein-Westfalen, Deutschland", null],
    ["Headquarter", null],
    ["engomo GmbH - Albstadt", "Albstadt"],
    ["Remote", null],
    ["Germany", null],
    [null, null],
  ])("%s -> %s", (location, city) => expect(readCity(location)).toBe(city));
});

describe("readIsInGermany", () => {
  it.each<[string | null, boolean | null]>([
    ["Berlin", true],
    ["Gilching, Bayern, Germany", true],
    ["London or Berlin", true],
    ["Amsterdam, Netherlands", false],
    ["Zurich HQ", false],
    ["Beacon / USA", false],
    ["İstanbul, Türkiye", false],
    ["Saarbruecken", true],
    ["Frankfurt (Oder)", true],
    ["Bernau", null],
    ["Remote", null],
    [null, null],
  ])("%s -> %s", (location, answer) => expect(readIsInGermany(location)).toBe(answer));
});

describe("readWorkplace", () => {
  it.each<[string, string, string, string | null]>([
    ["Working Student (Remote)", "Berlin", "", "remote"],
    ["Working Student", "Berlin", "Work 100% remote", "remote"],
    ["Student (hybrid / remote)", "Berlin", "", "hybrid"],
    ["Werkstudent", "Berlin", "Flexible Arbeitszeiten und mobiles Arbeiten", "hybrid"],
    ["Werkstudent", "Berlin", "Zwei Tage Homeoffice pro Woche", "hybrid"],
    ["Working Student", "Berlin", "We offer a hybrid work model", "hybrid"],
    ["Werkstudent", "Berlin", "Leider kein Homeoffice", "onsite"],
    ["Werkstudent", "Berlin", "Eigeninitiative und Anwesenheit vor Ort in München", "onsite"],
    ["Werkstudent", "Berlin", "Ein tolles Team", null],
    ["Werkstudent", "Berlin", "Software für hybride Antriebe und Hybrid Cloud", null],
    ["Remote Sensing Student", "Berlin", "", null],
  ])("%s, %s: %s", (title, city, text, expected) => {
    expect(readWorkplace(title, city, text)).toBe(expected);
  });
});

describe("student rules", () => {
  it("finds enrolment", () => {
    expect(readNeedsEnrolment("Du bist immatrikuliert")).toBe(true);
    expect(readNeedsEnrolment("You are enrolled at a German university")).toBe(true);
    expect(readNeedsEnrolment("Currently enrolled as a university student")).toBe(true);
    expect(readNeedsEnrolment("Join our team")).toBeNull();
  });

  it.each<[string, number | null]>([
    ["Du hast noch mindestens 2 Semester vor dir", 2],
    ["mindestens noch zwei Semester", 2],
    ["You have at least 3 semesters left", 3],
    ["ab dem 3. Semester", null],
    ["mindestens 2 Semester abgeschlossen", null],
  ])("%s", (text, semesters) => {
    expect(readMinSemestersLeft(text)).toBe(semesters);
  });
});

describe("readDeadline", () => {
  it.each<[string, string | null]>([
    ["Bewerbungsfrist: 31.01.2027", "2027-01-31"],
    ["Bewirb dich! Bewerbung bis zum 5. März 2027", "2027-03-05"],
    ["Application deadline: 2027-02-15", "2027-02-15"],
    ["Apply by February 1, 2027", "2027-02-01"],
    ["Apply by 1st February 2027", "2027-02-01"],
    ["Start: 01.03.2027", null],
    ["Bewerbungsfrist: 31.02.2027", null],
    ["Apply by 01/02/2027", null],
  ])("%s", (text, day) => {
    expect(readDeadline(text)?.toISOString().slice(0, 10) ?? null).toBe(day);
  });
});

describe("isSameJob", () => {
  const job: JobIdentity = {
    source: "arbeitnow",
    title: "Werkstudent (m/w/d) Softwareentwicklung",
    companyName: "Example GmbH",
    city: "Berlin",
  };
  const other: JobIdentity = {
    source: "personio",
    title: "Werkstudent:in Softwareentwicklung",
    companyName: "Example",
    city: "Berlin",
  };

  it("finds the same job on two pages", () => {
    expect(isSameJob(job, other)).toBe(true);
  });
  it.each<[string, Partial<JobIdentity>]>([
    ["another city", { city: "Hamburg" }],
    ["no city", { city: null }],
    ["another company", { companyName: "Sample AG" }],
    ["another title", { title: "Werkstudent Marketing" }],
    ["the same source", { source: "arbeitnow" }],
  ])("is not the same job with %s", (_, change) => {
    expect(isSameJob(job, { ...other, ...change })).toBe(false);
  });
});

it("parseJob reads a whole post", () => {
  const result = parseJob({
    title: "Werkstudent (m/w/d) Webentwicklung",
    location: "Munich, Germany",
    workplace: null,
    employmentType: null,
    tags: [],
    minHours: null,
    maxHours: null,
    text: [
      "Wir suchen dich für unser Team in München.",
      "Du bist immatrikuliert und hast noch mindestens 2 Semester.",
      "Du arbeitest 15-20 Stunden pro Woche mit React, TypeScript und Postgres.",
      "Gute Deutschkenntnisse (B2) und gutes Englisch.",
      "Bewerbungsfrist: 31.01.2027",
    ].join("\n"),
  });

  expect(result).toEqual({
    language: "de",
    jobKind: "student",
    isSoftware: true,
    city: "München",
    workplace: null,
    minHours: 15,
    maxHours: 20,
    germanLevel: "B2",
    germanSource: "stated",
    needsEnrolment: true,
    minSemestersLeft: 2,
    skills: ["PostgreSQL", "React", "TypeScript"],
    deadlineAt: new Date("2027-01-31T00:00:00Z"),
  });
});

it("parseJob trusts hours from the source more than the text", () => {
  const result = parseJob({
    title: "Working Student",
    location: null,
    workplace: null,
    employmentType: null,
    tags: [],
    minHours: 10,
    maxHours: 16,
    text: "20 hours per week",
  });

  expect([result.minHours, result.maxHours]).toEqual([10, 16]);
});
