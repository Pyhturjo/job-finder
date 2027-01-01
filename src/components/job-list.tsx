import Link from "next/link";
import type { JobRow } from "@/server/jobs";
import { JobAge } from "./job-age";
import { JobFacts } from "./job-facts";
import { MatchBadge } from "./match-badge";
import { SourceNote } from "./source-note";
import { StatusForm } from "./status-form";
import { focusStyle } from "./styles";

const MAX_SKILLS = 5;

export function JobList({ jobs }: { jobs: JobRow[] }) {
  return (
    <ul className="divide-y divide-line rounded-2xl border border-b-4 border-ink bg-white">
      {jobs.map((job) => (
        <li key={job.id} className="grid gap-x-6 gap-y-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <Link
              href={`/jobs/${job.id}`}
              className={`text-lg leading-snug font-semibold break-words underline-offset-4 hover:text-brand hover:underline ${focusStyle}`}
            >
              {job.title}
            </Link>
            <p className="break-words">
              {job.companyName}
              <SourceNote source={job.source} url={job.url} />
            </p>
            <div className="mt-2">
              <JobFacts job={job} />
            </div>
            <p className="mt-1 text-sm text-muted">
              <JobAge postedAt={job.postedAt} firstSeenAt={job.firstSeenAt} />
              {job.closedAt && <strong className="text-problem"> · Closed</strong>}
              {job.skills.length > 0 && (
                <>
                  <span className="sr-only">. Skills: </span>
                  <span aria-hidden="true"> · </span>
                  {job.skills.slice(0, MAX_SKILLS).join(", ")}
                  {job.skills.length > MAX_SKILLS && ` and ${job.skills.length - MAX_SKILLS} more`}
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 md:flex-col md:items-end">
            <StatusForm jobId={job.id} status={job.status} jobTitle={job.title} />
            <MatchBadge score={job.match.score} />
          </div>
        </li>
      ))}
    </ul>
  );
}
