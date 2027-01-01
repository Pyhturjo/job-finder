import { sql } from "drizzle-orm";
import type { CvChoices, CvContent } from "@/lib/tailor";
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

// Allowed values for some columns. TypeScript warns if we use anything else.
export const jobSources = [
  "arbeitnow",
  "arbeitsagentur",
  "workingstudentjobs",
  "githublist",
  "personio",
  "greenhouse",
  "lever",
  "ashby",
  "recruitee",
  "smartrecruiters",
  "manual",
] as const;
export const companySystems = [
  "personio",
  "greenhouse",
  "lever",
  "ashby",
  "recruitee",
  "smartrecruiters",
] as const;
export const workplaces = ["remote", "hybrid", "onsite"] as const;
export const jobKinds = ["student", "internship", "full_time", "other"] as const;
export const languageLevels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
// "none" means the post says German is not required.
export const germanLevels = ["none", ...languageLevels] as const;
export const germanSources = ["stated", "guessed", "unknown"] as const;
export const applicationStatuses = [
  "new",
  "saved",
  "applied",
  "interviewing",
  "offer",
  "rejected",
  "withdrawn",
] as const;

// The parts of a CV, in the order of the page.
export const cvKinds = [
  "summary",
  "education",
  "project",
  "experience",
  "skill",
  "language",
] as const;
export const cvLanguageLevels = [...languageLevels, "native"] as const;

// Every table has these two columns.
const id = () => integer("id").primaryKey().generatedAlwaysAsIdentity();
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

const time = (name: string) => timestamp(name, { withTimezone: true });

// "enableRLS" closes a table for everyone except its owner, which is this app.
// Without it, the public address of an online database could show your data.
export const companies = pgTable(
  "companies",
  {
    id: id(),
    createdAt: createdAt(),
    name: text("name").notNull(),
    system: text("system", { enum: companySystems }).notNull(),
    // The company's name inside that system, for example "docuware".
    slug: text("slug").notNull(),
    active: boolean("active").notNull().default(true),
    city: text("city"),
    website: text("website"),
    notes: text("notes").notNull().default(""),
    contacts: text("contacts").notNull().default(""),
    lastCheckedAt: time("last_checked_at"),
    lastError: text("last_error"),
  },
  (table) => [unique("companies_system_slug").on(table.system, table.slug)],
).enableRLS();

// An empty (null) value means the post does not say it.
export const jobs = pgTable(
  "jobs",
  {
    id: id(),
    createdAt: createdAt(),
    source: text("source", { enum: jobSources }).notNull(),
    externalId: text("external_id").notNull(),
    title: text("title").notNull(),
    companyName: text("company_name").notNull(),
    companyId: integer("company_id").references(() => companies.id, {
      onDelete: "set null",
    }),
    locationRaw: text("location_raw"),
    city: text("city"),
    workplace: text("workplace", { enum: workplaces }),
    url: text("url"),
    descriptionHtml: text("description_html").notNull(),
    descriptionText: text("description_text").notNull(),
    language: text("language", { enum: ["de", "en"] }),
    jobKind: text("job_kind", { enum: jobKinds }).notNull(),
    isSoftware: boolean("is_software").notNull(),
    minHours: integer("min_hours"),
    maxHours: integer("max_hours"),
    germanLevel: text("german_level", { enum: germanLevels }),
    germanSource: text("german_source", { enum: germanSources })
      .notNull()
      .default("unknown"),
    needsEnrolment: boolean("needs_enrolment"),
    minSemestersLeft: integer("min_semesters_left"),
    skills: text("skills").array().notNull().default([]),
    // The ones of "skills" that the post calls a plus, not a must.
    niceSkills: text("nice_skills").array().notNull().default([]),
    postedAt: time("posted_at"),
    deadlineAt: time("deadline_at"),
    firstSeenAt: time("first_seen_at").notNull().defaultNow(),
    lastSeenAt: time("last_seen_at").notNull().defaultNow(),
    closedAt: time("closed_at"),
    hidden: boolean("hidden").notNull().default(false),
    // The same job can come from two sources. The copy points to the main job,
    // and the jobs list shows only main jobs.
    mainJobId: integer("main_job_id").references((): AnyPgColumn => jobs.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    // The database refuses to save the same job twice.
    unique("jobs_source_company_external_id").on(
      table.source,
      table.companyName,
      table.externalId,
    ),
    index("jobs_posted_at").on(table.postedAt),
    index("jobs_company_id").on(table.companyId),
    index("jobs_main_job_id").on(table.mainJobId),
  ],
).enableRLS();

// One application per job. The cv_version_id column comes in Version 2.
export const applications = pgTable("applications", {
  id: id(),
  createdAt: createdAt(),
  jobId: integer("job_id")
    .notNull()
    .unique()
    .references(() => jobs.id, { onDelete: "cascade" }),
  status: text("status", { enum: applicationStatuses }).notNull().default("new"),
  appliedAt: time("applied_at"),
  nextActionAt: time("next_action_at"),
  notes: text("notes").notNull().default(""),
}).enableRLS();

// Every status change is kept, so reports can use the history later.
export const applicationEvents = pgTable(
  "application_events",
  {
    id: id(),
    createdAt: createdAt(),
    applicationId: integer("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    fromStatus: text("from_status", { enum: applicationStatuses }),
    toStatus: text("to_status", { enum: applicationStatuses }).notNull(),
    happenedAt: time("happened_at").notNull().defaultNow(),
  },
  (table) => [index("application_events_application_id").on(table.applicationId)],
).enableRLS();

export const fetchRuns = pgTable("fetch_runs", {
  id: id(),
  createdAt: createdAt(),
  startedAt: time("started_at").notNull().defaultNow(),
  finishedAt: time("finished_at"),
  source: text("source", { enum: jobSources }).notNull(),
  found: integer("found").notNull().default(0),
  new: integer("new").notNull().default(0),
  updated: integer("updated").notNull().default(0),
  skipped: integer("skipped").notNull().default(0),
  error: text("error"),
}).enableRLS();

// Your settings. The check at the end allows only one row, with id 1.
// "student" has a yearly number of days, "unrestricted" has no limit.
export const workPermits = ["not_yet", "student", "unrestricted"] as const;

export const profile = pgTable(
  "profile",
  {
    id: integer("id").primaryKey().default(1),
    createdAt: createdAt(),
    mode: text("mode", { enum: ["student", "full_time"] })
      .notNull()
      .default("student"),
    germanLevel: text("german_level", { enum: languageLevels }),
    englishLevel: text("english_level", { enum: languageLevels }),
    // An empty list means all of Germany.
    cities: text("cities").array().notNull().default([]),
    acceptRemote: boolean("accept_remote").notNull().default(true),
    maxHours: integer("max_hours").notNull().default(20),
    degree: text("degree"),
    expectedGraduation: date("expected_graduation"),
    enrolledFrom: date("enrolled_from"),
    // For the top of the CV and the letter. These never leave this computer.
    fullName: text("full_name"),
    email: text("email"),
    phone: text("phone"),
    address: text("address"),
    links: text("links").array().notNull().default([]),
    availableFrom: date("available_from"),
    workPermit: text("work_permit", { enum: workPermits }),
  },
  (table) => [check("profile_only_one_row", sql`${table.id} = 1`)],
).enableRLS();

// The master CV: everything you have really done, one row for each entry. The
// CV for a job is made from these rows only.
export const cvItems = pgTable(
  "cv_items",
  {
    id: id(),
    createdAt: createdAt(),
    kind: text("kind", { enum: cvKinds }).notNull(),
    title: text("title").notNull(),
    organisation: text("organisation"),
    // A month such as "2026-10". A start without an end means "until today".
    startMonth: text("start_month"),
    endMonth: text("end_month"),
    details: text("details").array().notNull().default([]),
    skills: text("skills").array().notNull().default([]),
    links: text("links").array().notNull().default([]),
    level: text("level", { enum: cvLanguageLevels }), // only for languages
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("cv_items_kind").on(table.kind, table.sortOrder)],
).enableRLS();

export const documentLanguages = ["en", "de"] as const;

// The CV you made for one job. "content" is exactly what the PDF shows.
export const cvVersions = pgTable(
  "cv_versions",
  {
    id: id(),
    createdAt: createdAt(),
    updatedAt: time("updated_at").notNull().defaultNow(),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    language: text("language", { enum: documentLanguages }).notNull(),
    content: jsonb("content").$type<CvContent>().notNull(),
    changes: jsonb("changes").$type<CvChoices>().notNull(),
    keywordBefore: integer("keyword_before").notNull(),
    keywordAfter: integer("keyword_after").notNull(),
    pages: integer("pages").notNull(),
  },
  (table) => [unique("cv_versions_job_language").on(table.jobId, table.language)],
).enableRLS();

export const coverLetters = pgTable(
  "cover_letters",
  {
    id: id(),
    createdAt: createdAt(),
    updatedAt: time("updated_at").notNull().defaultNow(),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    language: text("language", { enum: documentLanguages }).notNull(),
    body: text("body").notNull(),
  },
  (table) => [unique("cover_letters_job_language").on(table.jobId, table.language)],
).enableRLS();
