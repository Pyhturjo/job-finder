import Link from "next/link";
import { formatDate } from "@/lib/labels";
import type { JobRow } from "@/server/jobs";
import { JobFacts } from "./job-facts";
import { SourceNote } from "./source-note";
import { StatusForm } from "./status-form";
import { cardStyle, focusStyle } from "./styles";

export function JobList({ jobs }: { jobs: JobRow[] }) {
  return (
    <ul className="space-y-3">
      {jobs.map((job) => (
        <li
          key={job.id}
          className={`grid gap-4 transition-colors hover:border-brand lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center ${cardStyle}`}
        >
          <div className="min-w-0">
            <Link
              href={`/jobs/${job.id}`}
              className={`text-lg leading-snug font-semibold break-words hover:text-brand ${focusStyle}`}
            >
              {job.title}
            </Link>
            <p className="mt-0.5 break-words">{job.companyName}</p>
            <div className="mt-3">
              <JobFacts job={job} />
            </div>
            <p className="mt-3 text-sm text-muted">
              {formatDate(job.postedAt ?? job.firstSeenAt)}
              {job.closedAt && <strong className="text-red-700"> · Closed</strong>}
              <SourceNote source={job.source} url={job.url} />
            </p>
          </div>
          <StatusForm jobId={job.id} status={job.status} jobTitle={job.title} />
        </li>
      ))}
    </ul>
  );
}
