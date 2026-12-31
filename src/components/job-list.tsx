import Link from "next/link";
import { formatDate, formatGerman, formatHours, sourceLabels } from "@/lib/labels";
import type { JobRow } from "@/server/jobs";
import { StatusForm } from "./status-form";
import { linkStyle } from "./styles";

function factsOf(job: JobRow): string[] {
  const place = [job.city, job.isRemote && "Remote"].filter(Boolean).join(", ");
  const hours = formatHours(job.minHours, job.maxHours);
  const german = formatGerman({ level: job.germanLevel, source: job.germanSource });
  return [
    place || "City not stated",
    hours === "not stated" ? "Hours not stated" : hours,
    `German ${german}`,
  ];
}

export function JobList({ jobs }: { jobs: JobRow[] }) {
  return (
    <ul className="divide-y divide-slate-200 border-y border-slate-200">
      {jobs.map((job) => (
        <li
          key={job.id}
          className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(0,1fr)_12rem_8rem] md:items-start"
        >
          <div className="min-w-0">
            <Link href={`/jobs/${job.id}`} className={`font-medium break-words ${linkStyle}`}>
              {job.title}
            </Link>
            <p className="break-words">{job.companyName}</p>
            <p className="text-sm text-slate-600">
              {formatDate(job.postedAt ?? job.firstSeenAt)}
              {job.closedAt && <strong className="text-red-700"> · Closed</strong>}
              {job.source === "arbeitnow" && job.url && (
                <>
                  {" · via "}
                  <a href={job.url} target="_blank" rel="noreferrer" className={linkStyle}>
                    {sourceLabels.arbeitnow}
                  </a>
                </>
              )}
            </p>
          </div>
          <ul className="text-sm">
            {factsOf(job).map((fact) => (
              <li key={fact} className={fact.endsWith("not stated") ? "text-slate-600" : ""}>
                {fact}
              </li>
            ))}
          </ul>
          <div>
            <StatusForm jobId={job.id} status={job.status} jobTitle={job.title} />
          </div>
        </li>
      ))}
    </ul>
  );
}
