import {
  and, arrayContains, asc, count, desc, eq, ilike, inArray, isNotNull, isNull, lte, max, ne, or, sql,
  type SQL,
} from "drizzle-orm";
import type { Database } from "@/db/client";
import { applicationEvents, applications, germanLevels, jobs } from "@/db/schema";
import { type JobFilters, postedFilters, workplaceFilters } from "@/lib/job-filters";
import type { JobStatus } from "@/lib/labels";
import { type Match, matchJob, type Me } from "@/lib/match";
import { isRecent, jobDate } from "./job-age";
import { getMe, matchColumns } from "./match";
import type { Profile } from "./profile";

export const PAGE_SIZE = 25;

// A job without an application is new.
const status = sql<(typeof applications.$inferSelect)["status"]>`coalesce(${applications.status}, 'new')`;

const isStudentSoftware = and(eq(jobs.jobKind, "student"), eq(jobs.isSoftware, true));

const isTracked = and(isNotNull(applications.status), ne(applications.status, "new"));

// Closed jobs disappear, unless you saved them or applied.
const isOpenOrTracked = or(isNull(jobs.closedAt), isTracked);

// So do old posts. Jobs you added or hid yourself always stay in their list,
// unless you ask for a number of days.
function matchesAge({ posted, show }: Pick<JobFilters, "posted" | "show">): SQL | undefined {
  if (posted === "any") return undefined;
  if (posted) return isRecent(Number(posted));
  return show === "hidden" ? undefined : or(isRecent(), isTracked, eq(jobs.source, "manual"));
}

function matchesWorkplace(workplace: JobFilters["workplace"]): SQL | undefined {
  if (!workplace) return undefined;
  return workplace === "unknown" ? isNull(jobs.workplace) : eq(jobs.workplace, workplace);
}

export type JobCounts = { all: number; student: number; studentSoftware: number };

export async function countJobs(db: Database): Promise<JobCounts> {
  const open = and(isNull(jobs.closedAt), isNull(jobs.mainJobId), isRecent());
  const [all, student, studentSoftware] = await Promise.all([
    db.$count(jobs, open),
    db.$count(jobs, and(open, eq(jobs.jobKind, "student"))),
    db.$count(jobs, and(open, isStudentSoftware)),
  ]);
  return { all, student, studentSoftware };
}

// How many jobs have each status, for the start page.
export async function countByStatus(db: Database): Promise<Partial<Record<JobStatus, number>>> {
  const rows = await db
    .select({ status: applications.status, total: count() })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(and(isNull(jobs.mainJobId), eq(jobs.hidden, false)))
    .groupBy(applications.status);
  return Object.fromEntries(rows.map((row) => [row.status, row.total]));
}

// Every job with a status, for the application board. "since" is the day of the
// last status change.
export async function listApplications(db: Database) {
  const since = max(applicationEvents.happenedAt);
  return db
    .select({
      jobId: jobs.id,
      title: jobs.title,
      companyName: jobs.companyName,
      city: jobs.city,
      closedAt: jobs.closedAt,
      status: applications.status,
      since,
    })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .leftJoin(applicationEvents, eq(applicationEvents.applicationId, applications.id))
    .where(and(isNull(jobs.mainJobId), eq(jobs.hidden, false), ne(applications.status, "new")))
    .groupBy(jobs.id, applications.id)
    .orderBy(desc(since));
}
export type BoardJob = Awaited<ReturnType<typeof listApplications>>[number];

// "B1" keeps every job that needs B1 or less. Jobs that don't state a level
// stay too, because they may fit.
function needsAtMost(level: (typeof germanLevels)[number]): SQL | undefined {
  const enough = germanLevels.slice(0, germanLevels.indexOf(level) + 1);
  return or(isNull(jobs.germanLevel), inArray(jobs.germanLevel, enough));
}

function fitsHours(maxHours: number): SQL | undefined {
  return or(isNull(jobs.minHours), lte(jobs.minHours, maxHours));
}

function fitsProfile(profile: Profile): SQL | undefined {
  const { cities, acceptRemote, germanLevel, maxHours } = profile;
  return and(
    cities.length > 0
      ? or(
          isNull(jobs.city),
          inArray(jobs.city, cities),
          acceptRemote ? eq(jobs.workplace, "remote") : undefined,
        )
      : undefined,
    germanLevel ? needsAtMost(germanLevel) : undefined,
    fitsHours(maxHours),
  );
}

function matchesShow(show: JobFilters["show"]): SQL | undefined {
  switch (show) {
    case "software":
      // You chose the pasted jobs yourself, so they are always in the list.
      return or(isStudentSoftware, eq(jobs.source, "manual"));
    case "student":
    case "internship":
      return eq(jobs.jobKind, show);
    default:
      return undefined;
  }
}

function matchesSearch(search: string): SQL | undefined {
  // "%" and "_" have a special meaning in SQL searches, so we switch it off.
  const words = search.split(/\s+/).map((word) => `%${word.replace(/[\\%_]/g, "\\$&")}%`);
  return and(
    ...words.map((word) =>
      or(
        ilike(jobs.title, word),
        ilike(jobs.companyName, word),
        ilike(jobs.descriptionText, word),
      ),
    ),
  );
}

function toCondition(filters: JobFilters, profile: Profile): SQL | undefined {
  const { german } = filters;
  return and(
    isNull(jobs.mainJobId),
    eq(jobs.hidden, filters.show === "hidden"),
    isOpenOrTracked,
    matchesShow(filters.show),
    filters.q ? matchesSearch(filters.q) : undefined,
    filters.status ? eq(status, filters.status) : undefined,
    filters.city ? eq(jobs.city, filters.city) : undefined,
    matchesWorkplace(filters.workplace),
    german === "unknown" ? isNull(jobs.germanLevel) : undefined,
    german === "none" ? eq(jobs.germanLevel, "none") : undefined,
    german && german !== "unknown" && german !== "none" ? needsAtMost(german) : undefined,
    filters.hours ? fitsHours(Number(filters.hours)) : undefined,
    filters.skill ? arrayContains(jobs.skills, [filters.skill]) : undefined,
    filters.source ? eq(jobs.source, filters.source) : undefined,
    filters.fit ? fitsProfile(profile) : undefined,
    filters.language === "unknown" ? isNull(jobs.language) : undefined,
    filters.language && filters.language !== "unknown"
      ? eq(jobs.language, filters.language)
      : undefined,
    matchesAge(filters),
  );
}

// The order of the list. Jobs with the same value are sorted by date.
function toOrder(sort: JobFilters["sort"]): SQL[] {
  const newestFirst = [desc(jobDate), desc(jobs.id)];
  switch (sort) {
    case "oldest":
      return [asc(jobDate), asc(jobs.id)];
    case "company":
      return [sql`lower(${jobs.companyName})`, ...newestFirst];
    case "german": {
      // "none" is the first level in the list, and "not stated" comes last.
      const levels = sql.join(germanLevels.map((level) => sql`${level}`), sql`, `);
      return [sql`array_position(array[${levels}]::text[], ${jobs.germanLevel}) nulls last`, ...newestFirst];
    }
    default:
      return newestFirst;
  }
}

export type FilterCounts = Awaited<ReturnType<typeof countChoices>>;

// How many jobs each choice of two filters would show, so that you see it
// before you press. The other filters stay on.
export async function countChoices(db: Database, filters: JobFilters, profile: Profile) {
  const countEach = async <T extends string>(
    without: Partial<JobFilters>,
    choices: readonly T[],
    matches: (choice: T) => SQL | undefined,
  ) => {
    const numbers = Object.fromEntries(
      choices.map((choice) => [
        choice,
        sql<number>`count(*) filter (where ${matches(choice) ?? sql`true`})::int`,
      ]),
    ) as Record<T, SQL<number>>;
    const [row] = await db
      .select(numbers)
      .from(jobs)
      .leftJoin(applications, eq(applications.jobId, jobs.id))
      .where(toCondition({ ...filters, ...without }, profile));
    return row as Record<T, number>;
  };
  const [posted, workplace] = await Promise.all([
    countEach({ posted: "any" }, [...postedFilters, "usual"], (choice) =>
      matchesAge({ posted: choice === "usual" ? undefined : choice, show: filters.show }),
    ),
    countEach({ workplace: undefined }, workplaceFilters, matchesWorkplace),
  ]);
  return { posted, workplace };
}

const scoreOf = (match: Match) => match.score ?? -1;

// The score is not in the database, because it changes with your CV. So all
// jobs of the list are compared here. They come newest first, and "sort" keeps
// that order for jobs with the same score.
async function idsByMatch(db: Database, condition: SQL | undefined, me: Me): Promise<number[]> {
  const all = await db
    .select({ id: jobs.id, ...matchColumns })
    .from(jobs)
    .leftJoin(applications, eq(applications.jobId, jobs.id))
    .where(condition)
    .orderBy(...toOrder("newest"));
  return all
    .map((job) => ({ id: job.id, score: scoreOf(matchJob(job, me)) }))
    .sort((a, b) => b.score - a.score)
    .map((job) => job.id);
}

export type JobRow = Awaited<ReturnType<typeof listJobs>>["rows"][number];

export async function listJobs(db: Database, filters: JobFilters, profile: Profile) {
  const condition = toCondition(filters, profile);
  const countWhere = async (where: SQL | undefined) => {
    const [{ total }] = await db
      .select({ total: count() })
      .from(jobs)
      .leftJoin(applications, eq(applications.jobId, jobs.id))
      .where(where);
    return total;
  };
  const [total, withOld] = await Promise.all([
    countWhere(condition),
    filters.posted ? 0 : countWhere(toCondition({ ...filters, posted: "any" }, profile)),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(filters.page, pages);
  const first = (page - 1) * PAGE_SIZE;
  const me = await getMe(db, profile);
  const byMatch = filters.sort === "match" && me.skills.size > 0;
  const bestIds = byMatch ? (await idsByMatch(db, condition, me)).slice(first, first + PAGE_SIZE) : [];

  const rows = await db
    .select({
      ...matchColumns,
      id: jobs.id,
      title: jobs.title,
      companyName: jobs.companyName,
      postedAt: jobs.postedAt,
      firstSeenAt: jobs.firstSeenAt,
      closedAt: jobs.closedAt,
      source: jobs.source,
      url: jobs.url,
      status,
    })
    .from(jobs)
    .leftJoin(applications, eq(applications.jobId, jobs.id))
    .where(byMatch ? inArray(jobs.id, bestIds) : condition)
    .orderBy(...toOrder(filters.sort))
    .limit(PAGE_SIZE)
    .offset(byMatch ? 0 : first);
  if (byMatch) rows.sort((a, b) => bestIds.indexOf(a.id) - bestIds.indexOf(b.id));

  return {
    rows: rows.map((row) => ({ ...row, match: matchJob(row, me) })),
    hasCv: me.skills.size > 0,
    total,
    page,
    pages,
    oldAndLeftOut: filters.posted ? 0 : withOld - total,
  };
}

// The cities and skills for the filter menus, from the jobs in the current view.
export async function listFilterOptions(db: Database, { show, posted }: JobFilters) {
  const rows = await db
    .select({ city: jobs.city, skills: jobs.skills })
    .from(jobs)
    .leftJoin(applications, eq(applications.jobId, jobs.id))
    .where(
      and(
        isNull(jobs.mainJobId),
        eq(jobs.hidden, show === "hidden"),
        isOpenOrTracked,
        matchesShow(show),
        matchesAge({ show, posted }),
      ),
    );
  const sortNames = (names: Iterable<string>) =>
    [...new Set(names)].sort((a, b) => a.localeCompare(b, "de"));
  return {
    cities: sortNames(rows.flatMap((row) => row.city ?? [])),
    skills: sortNames(rows.flatMap((row) => row.skills)),
  };
}

export async function getJob(db: Database, id: number) {
  const [row] = await db
    .select({ job: jobs, application: applications })
    .from(jobs)
    .leftJoin(applications, eq(applications.jobId, jobs.id))
    .where(eq(jobs.id, id));
  if (!row) return null;

  const [events, copies] = await Promise.all([
    row.application
      ? db
          .select()
          .from(applicationEvents)
          .where(eq(applicationEvents.applicationId, row.application.id))
          .orderBy(desc(applicationEvents.happenedAt), desc(applicationEvents.id))
      : [],
    db
      .select({ id: jobs.id, source: jobs.source, url: jobs.url })
      .from(jobs)
      .where(eq(jobs.mainJobId, id)),
  ]);
  return { ...row, events, copies };
}
