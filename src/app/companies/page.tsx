import type { Metadata } from "next";
import { FollowCompanyForm } from "@/components/follow-company-form";
import { PageFrame } from "@/components/page-frame";
import { cardStyle, focusStyle, linkStyle, quietButtonStyle } from "@/components/styles";
import { formatTime, sourceLabels } from "@/lib/labels";
import { careersPage, starterCompanies } from "@/lib/sources/companies";
import { listCompanies } from "@/server/companies";
import { getPageDb } from "@/server/request-db";
import { changeActive, followStarterCompanies, unfollowCompany } from "./actions";

export const metadata: Metadata = { title: "Companies" };

export default async function CompaniesPage() {
  const rows = await listCompanies(await getPageDb());
  const followed = new Set(rows.map(({ company }) => `${company.system}/${company.slug}`));
  const missing = starterCompanies.filter(
    ({ system, slug }) => !followed.has(`${system}/${slug}`),
  ).length;

  return (
    <PageFrame
      title="Companies"
      intro="Follow a company to get jobs from its own careers page. This works for pages on Personio, Recruitee, Greenhouse, Lever, Ashby and SmartRecruiters. From SmartRecruiters, only student software jobs are saved, because its companies are very big."
    >
      <div className={cardStyle}>
        <FollowCompanyForm />
      </div>

      {rows.length === 0 && (
        <p className="mt-6">
          You don&apos;t follow any company yet. Paste a link above, or begin with the
          starter list.
        </p>
      )}
      {missing > 0 && (
        <form action={followStarterCompanies} className="mt-4">
          <button type="submit" className={quietButtonStyle}>
            Add {missing} {missing === 1 ? "company" : "companies"} from the starter list
          </button>
        </form>
      )}

      <ul className="mt-6 grid gap-3 empty:hidden lg:grid-cols-2">
        {rows.map(({ company, openJobs }) => (
          <li
            key={company.id}
            className={`flex flex-wrap items-start justify-between gap-x-6 gap-y-3 ${cardStyle}`}
          >
            <div className="min-w-0">
              <p className="text-lg font-semibold break-words">
                {company.name}
                {!company.active && <span className="text-muted"> (paused)</span>}
              </p>
              <p className="text-sm text-muted">
                <a
                  href={careersPage(company)}
                  target="_blank"
                  rel="noreferrer"
                  className={linkStyle}
                >
                  {sourceLabels[company.system]} page
                </a>
                {" · "}
                {openJobs === 1 ? "1 open job" : `${openJobs} open jobs`} in Germany
                {" · "}
                {company.lastCheckedAt
                  ? `checked ${formatTime(company.lastCheckedAt)}`
                  : "not checked yet"}
              </p>
              {company.lastError && (
                <p className="text-sm text-red-700">Last try failed: {company.lastError}</p>
              )}
            </div>
            <div className="flex items-start gap-3">
              <form action={changeActive}>
                <input type="hidden" name="companyId" value={company.id} />
                <input type="hidden" name="active" value={company.active ? "no" : "yes"} />
                <button
                  type="submit"
                  className={quietButtonStyle}
                  aria-label={`${company.active ? "Pause" : "Resume"} ${company.name}`}
                >
                  {company.active ? "Pause" : "Resume"}
                </button>
              </form>
              <details className="text-sm">
                <summary className={`flex min-h-11 items-center px-2 text-muted hover:text-ink ${focusStyle}`} aria-label={`Remove ${company.name}`}>
                  Remove
                </summary>
                <form action={unfollowCompany} className="mt-1 max-w-48">
                  <input type="hidden" name="companyId" value={company.id} />
                  <p className="mb-2">Its jobs and your notes stay.</p>
                  <button type="submit" className={quietButtonStyle}>
                    Yes, remove
                  </button>
                </form>
              </details>
            </div>
          </li>
        ))}
      </ul>
    </PageFrame>
  );
}
