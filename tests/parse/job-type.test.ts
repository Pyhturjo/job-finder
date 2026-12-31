import { describe, expect, it } from "vitest";
import { readJobKind } from "@/lib/parse/job-kind";
import { readLanguage } from "@/lib/parse/language";
import { isSoftwareJob } from "@/lib/parse/software";

describe("readJobKind", () => {
  it.each([
    ["Werkstudent Softwareentwicklung (m/w/d)", "student"],
    ["Werkstudium in der Webentwicklung", "student"],
    ["Werkstudierende Cyber Security", "student"],
    ["Werkstudent:in Backend", "student"],
    ["Werkstudent*in Data", "student"],
    ["WERKSTUDENTIN IT", "student"],
    ["Working Student Frontend", "student"],
    ["Student Assistant Web Development", "student"],
    ["Studentische Hilfskraft Informatik", "student"],
    ["Studentische Assistenz Marketing", "student"],
    ["HiWi am Lehrstuhl", "student"],
    ["Praktikum oder Werkstudent KI", "student"],
    ["Praktikum Softwareentwicklung", "internship"],
    ["Praktikant (m/w/d) IT", "internship"],
    ["Internship Data Science", "internship"],
    ["Software Engineering Intern", "internship"],
    ["Software Engineer", "other"],
    ["International Sales Manager", "other"],
    ["Student Advisor", "other"],
  ])("%s -> %s", (title, kind) => {
    expect(readJobKind(title)).toBe(kind);
  });

  it("uses the job type from the source when the title does not say it", () => {
    expect(readJobKind("Software Engineer", "Full-time")).toBe("full_time");
    expect(readJobKind("Software Engineer", "FullTime")).toBe("full_time");
    expect(readJobKind("Backend Developer", "working_student, part-time")).toBe("student");
    expect(readJobKind("Backend Developer", "Intern")).toBe("internship");
    expect(readJobKind("Backend Developer", "International contract")).toBe("other");
  });
});

describe("isSoftwareJob", () => {
  it.each([
    "Werkstudent Softwareentwicklung",
    "Working Student Full-Stack",
    "Werkstudent Webentwicklung",
    "Werkstudent KI",
    "Working Student AI",
    "Werkstudent QA",
    "Working Student Data Engineering",
    "Werkstudent Testautomatisierung",
    "Working Student Sales Engineering Software",
    "Working Student - Query Engine / Database Systems",
    "Werkstudent Tech, KI & IT-Infrastruktur",
    "Working Student Marketing Data",
    "Working Student | Embedded Systems & Robotics",
    "Werkstudium in der Webentwicklung",
    "Working Student Web Development (f/m/x)",
    "Werkstudent (m/w/d) Anwendungsentwicklung",
    "Werkstudent Python-Programmierung",
    "Werkstudent Design Systeme/Entwicklung (m/w/d/x)",
    "Werkstudent KI & Prozessautomatisierung (m/w/d)",
    "Werkstudent im Bereich Entwicklung Webanwendung im Projektmanagement Umfeld",
    "Working Student AI Engineer",
    "Werkstudent Analytics Engineering & BI",
    "Werkstudent (m/w/d) Digital Analytics & Tracking Engineering",
    "Werkstudent Softwareentwicklung in der Fahrzeugentwicklung",
    "Werkstudent Data Science und KI in der Fahrzeugentwicklung",
  ])("yes: %s", (title) => expect(isSoftwareJob(title)).toBe(true));

  it.each([
    "Werkstudent Geschäftsentwicklung",
    "Werkstudent technische Projektleitung E/E-Systementwicklung (m/w/d)",
    "Werkstudent im Fertigungsbereich Backend - Management Assistant (w/m/div.)",
    "Werkstudent Design Entwicklung - Erprobung der Displays (w/m/div.)",
    "Werkstudent (m/w/d) Telefonakquise und Kundenkontakt, Software für Transport und Logistik",
    "Working Student (f/m/d) - Software Sales Support in Supply Chain Management",
    "Werkstudent (m/w/d) Marketing, Social Media und Content für Logistik-Software",
    "Working Student (f/m/d) – Retail Market Development & AI",
    "Werkstudent Interne Kommunikation Cloud (m/w/d)",
    "Werkstudent*in SPS-Programmierung & Mobile Robot",
    "Werkstudent*in eDrive Entwicklung",
    "Werkstudent (m/w/d) - Produktentwicklung",
    "Werkstudent*in Entwicklung Verbrennungsmotoren",
    "Werkstudent*in Karosserie-Strukturentwicklung",
    "Werkstudent in der elektrischen Entwicklung",
    "Werkstudent Engineering (m/w/d)",
    "Werkstudent im Cost Engineering",
    "Werkstudent SPS-Programmierung",
    "Werkstudent Datenschutz",
    "Working Student - Legal, Data Protection & Compliance",
    "Werkstudent Forschung & Entwicklung",
    "Werkstudent Personalentwicklung",
    "Working Student Business Development",
    "Working Student Civil Engineering",
    "Mechanical Engineer",
    "Werkstudent Projektentwicklung Photovoltaik",
    "Sales Engineer",
    "Werkstudent Marketing Kiel",
    "Working Student Retail",
    "Werkstudent*in (m/w/d) Marketing – Web & Performance",
    "Werkstudent:in Hardwareentwicklung Elektronik (w/m/d)",
    "Werkstudent:in Technischer Vertrieb & E-Commerce - Raspberry Pi / Embedded (m/w/d)",
    "Werkstudent (m/w/d) Customer Success & Onboarding | KI-Startup",
    "Werkstudent*in KI Business Development (all genders)",
    "Working Student - AI Product Designer (m/f/d)",
    "Working Student - Electrical Engineering (F/M/D)",
    "Working Student - Quality Engineering (m/f/d)",
    "Werkstudent (w/m/d) Sales Operations Cloud",
    "Werkstudent:in Paid Growth & Content (m/w/d) – Meta Ads, Creatives & AI",
  ])("no: %s", (title) => expect(isSoftwareJob(title)).toBe(false));

  it("uses tags, but not to overrule a clear title", () => {
    expect(isSoftwareJob("Werkstudent IT", ["Software Development"])).toBe(true);
    expect(isSoftwareJob("Werkstudent Bau", ["Engineering"])).toBe(false);
    expect(isSoftwareJob("Sales Engineer", ["Software"])).toBe(false);
    expect(isSoftwareJob("Werkstudent Vertrieb", ["Cloud", "Software"])).toBe(false);
  });
});

describe("readLanguage", () => {
  it("finds German and English posts", () => {
    expect(readLanguage("Wir suchen dich für unser Team und die Arbeit mit der Cloud")).toBe("de");
    expect(readLanguage("We are looking for you to join our team and work with the cloud")).toBe("en");
  });
  it("returns null when it can't tell", () => {
    expect(readLanguage("React, Node.js")).toBeNull();
  });
});

it.each([
  ["Webneo GmbH - Wir sind Marketing: Werkstudent Designer – Mediengestalter Digital und Print", false],
  ["Werkstudent/-in CE Website-Management (m/w/d)", false],
  ["webit! Gesellschaft für neue Medien mbH: Werkstudent für Frontend-Webentwicklung", true],
  ["GISA GmbH: Werkstudent:in SAP Entwicklung (m/w/d)*", true],
  ["Werkstudent/in Webdesign", true],
])("company names and website texts: %s", (title, expected) => {
  expect(isSoftwareJob(title)).toBe(expected);
});

it("does not count a plain \"Bereich Entwicklung\"", () => {
  expect(isSoftwareJob("Werkstudent (m/w/d) im Bereich Entwicklung 10-25 h / Woche")).toBe(false);
  expect(isSoftwareJob("Werkstudent im Bereich Entwicklung Webanwendung")).toBe(true);
});
