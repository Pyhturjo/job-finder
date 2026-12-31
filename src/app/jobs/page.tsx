import type { Metadata } from "next";
import Link from "next/link";
import { JobFilterForm } from "@/components/job-filter-form";
import { JobList } from "@/components/job-list";
import { PageFrame } from "@/components/page-frame";
import { cardStyle, linkStyle, quietButtonStyle } from "@/components/styles";
import { countActiveFilters, jobsUrl, readFilters } from "@/lib/job-filters";
import { MAX_AGE_DAYS } from "@/server/job-age";
import { countJobs, listFilterOptions, listJobs } from "@/server/jobs";
import { getProfile } from "@/server/profile";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const filters = readFilters(await searchParams);
  const db = await getPageDb();
  const profile = await getProfile(db);
  const [{ rows, total, page, pages, oldAndLeftOut }, options, counts] = await Promise.all([
    listJobs(db, filters, profile),
    listFilterOptions(db, filters),
    countJobs(db),
  ]);
  const isFiltered = Boolean(filters.q) || countActiveFilters(filters) > 0;

  return (
    <PageFrame title="Jobs">
      <JobFilterForm filters={filters} {...options} />

      <p role="status" className="mt-4 mb-3 text-sm text-muted">
        {total === 1 ? "1 job" : `${total} jobs`}, newest first
        {oldAndLeftOut > 0 && (
          <>
            . {oldAndLeftOut} older than {MAX_AGE_DAYS} days{" "}
            {oldAndLeftOut === 1 ? "is" : "are"} left out.{" "}
            <Link href={jobsUrl({ ...filters, old: "yes", page: 1 })} className={linkStyle}>
              Show {oldAndLeftOut === 1 ? "it" : "them"} too
            </Link>
          </>
        )}
        {filters.old && (
          <>
            , with old posts.{" "}
            <Link href={jobsUrl({ ...filters, old: undefined, page: 1 })} className={linkStyle}>
              Leave out posts older than {MAX_AGE_DAYS} days
            </Link>
          </>
        )}
      </p>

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
    </PageFrame>
  );
}
