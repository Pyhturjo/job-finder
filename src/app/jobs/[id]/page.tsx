import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { JobText } from "@/components/job-text";
import { NotesForm } from "@/components/notes-form";
import { StatusForm } from "@/components/status-form";
import { buttonStyle, linkStyle, quietButtonStyle } from "@/components/styles";
import {
  formatDate, formatGerman, formatHours, formatRemote, formatTime, sourceLabels, statusLabels,
} from "@/lib/labels";
import { htmlToBlocks } from "@/lib/parse/blocks";
import { getJob } from "@/server/jobs";
import { getPageDb } from "@/server/request-db";
import { changeHidden } from "../actions";

// The title and the page both need the job. "cache" reads it only once.
const loadJob = cache(async (idText: string) => {
  const id = Number(idText);
  // PostgreSQL numbers end at 2147483647, so a bigger id can't exist.
  if (!/^\d{1,10}$/.test(idText) || id > 2_147_483_647) return null;
  return getJob(await getPageDb(), id);
});

export async function generateMetadata({ params }: PageProps<"/jobs/[id]">): Promise<Metadata> {
  const saved = await loadJob((await params).id);
  return { title: saved?.job.title ?? "Job not found" };
}

export default async function JobPage({ params }: PageProps<"/jobs/[id]">) {
  const saved = await loadJob((await params).id);
  if (!saved) notFound();
  const { job, application, events, copies } = saved;

  const facts: [string, string][] = [
    ["City", job.city ?? "not stated"],
    ["Remote", formatRemote(job.isRemote)],
    ["Hours", formatHours(job.minHours, job.maxHours)],
    ["German level", formatGerman({ level: job.germanLevel, source: job.germanSource })],
    ["Enrolment needed", job.needsEnrolment ? "yes" : "not stated"],
    ["Semesters left", job.minSemestersLeft ? `at least ${job.minSemestersLeft}` : "not stated"],
    ["Deadline", formatDate(job.deadlineAt)],
    ["Posted", formatDate(job.postedAt)],
    ["Skills", job.skills.join(", ") || "none found"],
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold break-words">{job.title}</h1>
      <p className="mt-1 text-lg">{job.companyName}</p>
      {job.closedAt && (
        <p className="mt-2 font-medium text-red-700">
          This job is closed since {formatDate(job.closedAt)}.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {job.url && (
          <a href={job.url} target="_blank" rel="noreferrer" className={buttonStyle}>
            Open and apply
          </a>
        )}
        <StatusForm jobId={job.id} status={application?.status ?? "new"} jobTitle={job.title} />
        <form action={changeHidden}>
          <input type="hidden" name="jobId" value={job.id} />
          <input type="hidden" name="hidden" value={job.hidden ? "no" : "yes"} />
          <button type="submit" className={quietButtonStyle}>
            {job.hidden ? "Show in the list again" : "Hide this job"}
          </button>
        </form>
      </div>

      <dl className="mt-6 grid gap-x-8 gap-y-3 border-y border-slate-200 py-4 sm:grid-cols-2 lg:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className={value === "not stated" ? "text-slate-600" : "font-medium"}>{value}</dd>
          </div>
        ))}
      </dl>
      {job.germanSource === "guessed" && (
        <p className="mt-2 text-sm text-slate-600">
          The post is in German but does not name a level, so B2 is a guess.
        </p>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="post">
          <h2 id="post" className="mb-3 text-xl font-semibold">
            The post
          </h2>
          {job.source === "adzuna" && (
            <p className="mb-3 text-sm text-slate-600">
              These are only the first lines, from{" "}
              <a href="https://www.adzuna.de" target="_blank" rel="noreferrer" className={linkStyle}>
                Jobs by Adzuna
              </a>
              . Press &quot;Open and apply&quot; to read the whole post.
            </p>
          )}
          <JobText blocks={htmlToBlocks(job.descriptionHtml)} language={job.language} />
        </section>

        <div className="space-y-8">
          <NotesForm jobId={job.id} notes={application?.notes ?? ""} />

          <section aria-labelledby="history">
            <h2 id="history" className="font-semibold">
              History
            </h2>
            <ul className="mt-2 space-y-1 text-sm">
              {events.map((event) => (
                <li key={event.id}>
                  {formatTime(event.happenedAt)}: {statusLabels[event.toStatus]}
                </li>
              ))}
              <li>{formatTime(job.firstSeenAt)}: Added to Job Finder</li>
            </ul>
          </section>

          <section aria-labelledby="sources">
            <h2 id="sources" className="font-semibold">
              Found on
            </h2>
            <ul className="mt-2 space-y-1 text-sm">
              {[job, ...copies].map((copy) => (
                <li key={copy.id}>
                  {copy.url ? (
                    <a href={copy.url} target="_blank" rel="noreferrer" className={linkStyle}>
                      via {sourceLabels[copy.source]}
                    </a>
                  ) : (
                    sourceLabels[copy.source]
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
