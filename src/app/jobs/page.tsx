import type { Metadata } from "next";
import Link from "next/link";
import { ActiveFilters } from "@/components/active-filters";
import { FilterPanel } from "@/components/filter-panel";
import { JobFilterForm, JobSearch } from "@/components/job-filter-form";
import { JobList } from "@/components/job-list";
import { PageFrame } from "@/components/page-frame";
import { SortMenu } from "@/components/sort-menu";
import { cardStyle, linkStyle, quietButtonStyle } from "@/components/styles";
import { activeFilters, jobsUrl, readFilters } from "@/lib/job-filters";
import { MAX_AGE_DAYS } from "@/server/job-age";
import { countChoices, countJobs, listFilterOptions, listJobs } from "@/server/jobs";
import { getProfile } from "@/server/profile";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const filters = readFilters(await searchParams);
  const db = await getPageDb();
  const profile = await getProfile(db);
  const [{ rows, hasCv, total, page, pages, oldAndLeftOut }, choices, options, counts] = await Promise.all([
    listJobs(db, filters, profile),
    countChoices(db, filters, profile),
    listFilterOptions(db, filters),
    countJobs(db),
  ]);
  const active = activeFilters(filters);
  const isFiltered = Boolean(filters.q) || active.length > 0;

  return (
    <PageFrame title="Jobs">
      <JobSearch filters={filters} />
      <div className="mt-4 grid gap-5 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start">
        <FilterPanel active={active.length}>
          <JobFilterForm filters={filters} counts={choices} {...options} />
        </FilterPanel>

        <div className="min-w-0">
          <ActiveFilters filters={filters} />
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p role="status">
              <strong>{total === 1 ? "1 job" : `${total} jobs`}</strong>
              {oldAndLeftOut > 0 && (
                <span className="text-sm text-muted">
                  {" "}
                  from the last {MAX_AGE_DAYS} days.{" "}
                  <Link
                    href={jobsUrl({ ...filters, posted: "any", page: 1 })}
                    className={linkStyle}
                  >
                    Show {oldAndLeftOut} older
                  </Link>
                </span>
              )}
            </p>
            <SortMenu filters={filters} />
          </div>

          {filters.sort === "match" && !hasCv && (
            <p className={`mb-3 ${cardStyle}`}>
              The app compares jobs with the skills in your CV.{" "}
              <Link href="/cv" className={linkStyle}>
                Add your skills to My CV
              </Link>{" "}
              first.
            </p>
          )}
          {rows.length > 0 && <JobList jobs={rows} />}

          {rows.length === 0 && isFiltered && (
            <p className={cardStyle}>
              No job matches your search.{" "}
              <Link href="/jobs" className={linkStyle}>
                Clear all filters
              </Link>
            </p>
          )}
          {rows.length === 0 && !isFiltered && (
            <p className={cardStyle}>
              {counts.all === 0 ? "No jobs are saved yet. " : "No student software jobs were found yet. "}
              <Link href="/" className={linkStyle}>
                Fetch jobs
              </Link>{" "}
              or{" "}
              <Link href="/companies" className={linkStyle}>
                follow more companies
              </Link>
              .
            </p>
          )}

          {pages > 1 && (
            <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-4">
              {page > 1 && (
                <Link href={jobsUrl({ ...filters, page: page - 1 })} className={quietButtonStyle}>
                  Previous
                </Link>
              )}
              <span>
                Page {page} of {pages}
              </span>
              {page < pages && (
                <Link href={jobsUrl({ ...filters, page: page + 1 })} className={quietButtonStyle}>
                  Next
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
    </PageFrame>
  );
}
