import Link from "next/link";
import type { JobRow } from "@/server/jobs";
import { CompanyMark } from "./company-mark";
import { JobAge } from "./job-age";
import { JobFacts } from "./job-facts";
import { MatchBadge } from "./match-badge";
import { SourceNote } from "./source-note";
import { StatusForm } from "./status-form";
import { cardStyle, focusStyle } from "./styles";

const MAX_SKILLS = 5;

export function JobList({ jobs }: { jobs: JobRow[] }) {
  return (
    <ul className="space-y-3">
      {jobs.map((job) => (
        <li
          key={job.id}
          className={`grid gap-x-4 gap-y-3 transition-colors hover:border-brand md:grid-cols-[minmax(0,1fr)_auto] ${cardStyle}`}
        >
          <div className="flex gap-4">
            <CompanyMark name={job.companyName} />
            <div className="min-w-0 grow">
              <Link
                href={`/jobs/${job.id}`}
                className={`text-lg leading-snug font-semibold break-words hover:text-brand ${focusStyle}`}
              >
                {job.title}
              </Link>
              <p className="mt-0.5 break-words text-muted">
                {job.companyName}
                <SourceNote source={job.source} url={job.url} />
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-2">
            <MatchBadge score={job.match.score} />
            <JobAge postedAt={job.postedAt} firstSeenAt={job.firstSeenAt} />
            <JobFacts job={job} />
            {job.closedAt && <strong className="text-sm text-red-700">Closed</strong>}
          </div>
          {job.skills.length > 0 && (
            <p className="text-sm text-muted md:col-span-2">
              <span className="sr-only">Skills: </span>
              {job.skills.slice(0, MAX_SKILLS).join(" · ")}
              {job.skills.length > MAX_SKILLS && ` · ${job.skills.length - MAX_SKILLS} more`}
            </p>
          )}

          <div className="md:col-start-2 md:row-start-1">
            <StatusForm jobId={job.id} status={job.status} jobTitle={job.title} />
          </div>
        </li>
      ))}
    </ul>
  );
}
