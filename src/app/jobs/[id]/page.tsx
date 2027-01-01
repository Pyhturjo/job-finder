import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { JobAge } from "@/components/job-age";
import { JobFacts } from "@/components/job-facts";
import { JobText } from "@/components/job-text";
import { MatchReport } from "@/components/match-report";
import { NotesForm } from "@/components/notes-form";
import { PostHelper } from "@/components/post-helper";
import { StatusForm } from "@/components/status-form";
import { buttonStyle, cardStyle, linkStyle, quietButtonStyle } from "@/components/styles";
import { formatDate, formatTime, githubListPage, sourceLabels, statusLabels } from "@/lib/labels";
import { matchJob } from "@/lib/match";
import { htmlToBlocks } from "@/lib/parse/blocks";
import { loadJob } from "@/server/job-page";
import { getMe } from "@/server/match";
import { getProfile } from "@/server/profile";
import { getPageDb } from "@/server/request-db";
import { changeHidden } from "../actions";

export async function generateMetadata({ params }: PageProps<"/jobs/[id]">): Promise<Metadata> {
  const saved = await loadJob((await params).id);
  return { title: saved?.job.title ?? "Job not found" };
}

export default async function JobPage({ params }: PageProps<"/jobs/[id]">) {
  const saved = await loadJob((await params).id);
  if (!saved) notFound();
  const { job, application, events, copies } = saved;
  const db = await getPageDb();
  const match = matchJob(job, await getMe(db, await getProfile(db)));

  const facts: [string, string][] = [
    ["Enrolment needed", job.needsEnrolment ? "yes" : "not stated"],
    ["Semesters left", job.minSemestersLeft ? `at least ${job.minSemestersLeft}` : "not stated"],
    ["Deadline", formatDate(job.deadlineAt)],
    ["Posted", formatDate(job.postedAt)],
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 pt-6 pb-12">
      <Link href="/jobs" className={`text-sm ${linkStyle}`}>
        All jobs
      </Link>
      <h1 className="mt-3 max-w-4xl text-3xl leading-tight font-semibold tracking-tight break-words">
        {job.title}
      </h1>
      <p className="mt-1 mb-4 text-lg">{job.companyName}</p>
      <JobFacts job={job} />
      <p className="mt-2">
        <JobAge postedAt={job.postedAt} firstSeenAt={job.firstSeenAt} />
      </p>
      {job.germanSource === "guessed" && (
        <p className="mt-2 text-sm text-muted">
          The post needs German but does not name a level, so B2 is a guess.
        </p>
      )}
      {job.closedAt && (
        <p className="mt-3 font-medium text-red-700">
          This job is closed since {formatDate(job.closedAt)}.
        </p>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="space-y-5 lg:order-last">
          <section aria-label="Apply" className={`space-y-3 ${cardStyle}`}>
            {job.url && (
              <a
                href={job.url}
                target="_blank"
                rel="noreferrer"
                className={`w-full ${buttonStyle}`}
              >
                Open and apply
                <Icon name="out" />
              </a>
            )}
            <Link href={`/jobs/${job.id}/cv`} className={`w-full ${quietButtonStyle}`}>
              <Icon name="cv" className="size-4" />
              Tailor my CV
            </Link>
            <Link href={`/jobs/${job.id}/letter`} className={`w-full ${quietButtonStyle}`}>
              <Icon name="letter" className="size-4" />
              Cover letter
            </Link>
            <StatusForm jobId={job.id} status={application?.status ?? "new"} jobTitle={job.title} />
            <form action={changeHidden}>
              <input type="hidden" name="jobId" value={job.id} />
              <input type="hidden" name="hidden" value={job.hidden ? "no" : "yes"} />
              <button type="submit" className={`text-sm ${linkStyle}`}>
                {job.hidden ? "Show in the list again" : "Hide this job"}
              </button>
            </form>
          </section>

          <dl className={`grid grid-cols-2 gap-3 ${cardStyle}`}>
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-muted">{label}</dt>
                <dd className={value === "not stated" ? "text-muted" : "font-medium"}>{value}</dd>
              </div>
            ))}
          </dl>

          <div className={cardStyle}>
            <NotesForm jobId={job.id} notes={application?.notes ?? ""} />
          </div>
        </div>

        <div className="space-y-5">
          <MatchReport match={match} />
          {job.language === "de" && <PostHelper job={job} />}
          <section aria-labelledby="post" className={cardStyle}>
            <h2 id="post" className="text-xl font-semibold">
              The post
            </h2>
            {job.skills.length > 0 && (
              <ul aria-label="Skills" className="mt-3 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-md bg-brand-soft px-2 py-1 text-sm font-medium text-brand-dark"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            )}
            {job.source === "githublist" && (
              <p className="mt-3 text-sm text-muted">
                This{" "}
                <a href={githubListPage} target="_blank" rel="noreferrer" className={linkStyle}>
                  list on GitHub
                </a>{" "}
                has only the title, company and city. Press &quot;Open and apply&quot; to read
                the whole post.
              </p>
            )}
            {job.source === "workingstudentjobs" && (
              <p className="mt-3 text-sm text-muted">
                workingstudentjobs.de shares only these facts. Press &quot;Open and apply&quot; to
                read the whole post.
              </p>
            )}
            <div className="mt-4">
              <JobText blocks={htmlToBlocks(job.descriptionHtml)} language={job.language} />
            </div>
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <section aria-labelledby="history" className={cardStyle}>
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

            <section aria-labelledby="sources" className={cardStyle}>
              <h2 id="sources" className="font-semibold">
                Found on
              </h2>
              <ul className="mt-2 space-y-1 text-sm">
                {[job, ...copies].map((copy) => (
                  <li key={copy.id}>
                    {copy.url ? (
                      <a href={copy.url} target="_blank" rel="noreferrer" className={linkStyle}>
                        {sourceLabels[copy.source]}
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
      </div>
    </main>
  );
}
