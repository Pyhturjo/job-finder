import { formatDate, formatHours, workplaceLabels } from "@/lib/labels";
import { findGermanSentence } from "@/lib/parse/german-level";
import { readPostParts } from "@/lib/parse/post-parts";
import type { getJob } from "@/server/jobs";
import { JobText } from "./job-text";
import { cardStyle } from "./styles";

type Job = NonNullable<Awaited<ReturnType<typeof getJob>>>["job"];

// A few English sentences made only from facts that the app read in the post.
function summarize(job: Job): string {
  const place = job.city ?? (job.workplace === "remote" ? "remote" : null);
  const hours = formatHours(job.minHours, job.maxHours);
  const must = job.skills.filter((skill) => !job.niceSkills.includes(skill));
  return [
    `${job.companyName} looks for a ${job.jobKind === "student" ? "working student" : "new colleague"}${place ? ` (${place})` : ""}.`,
    job.workplace && `Workplace: ${workplaceLabels[job.workplace]}.`,
    hours !== "not stated" && `Hours: ${hours}.`,
    must.length > 0 && `You should know ${must.join(", ")}.`,
    job.niceSkills.length > 0 && `A plus: ${job.niceSkills.join(", ")}.`,
    job.needsEnrolment && "You must be enrolled at a university.",
    job.minSemestersLeft && `You need at least ${job.minSemestersLeft} semesters left.`,
    job.deadlineAt && `Apply by ${formatDate(job.deadlineAt)}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

// Helps to understand a German post: English facts, then the two parts of the
// text that matter most.
export function PostHelper({ job }: { job: Job }) {
  const { tasks, needs } = readPostParts(job.descriptionHtml);
  const phrase = findGermanSentence(job.descriptionText, job.germanLevel);
  const level =
    job.germanLevel === null
      ? "The post gives no clear level."
      : job.germanLevel === "none"
        ? "German is not required."
        : job.germanSource === "guessed"
          ? `${job.germanLevel} is a guess, because the post names no level.`
          : `You need ${job.germanLevel}.`;
  const blocks = [
    ...(tasks.length > 0
      ? [{ type: "heading" as const, text: "Aufgaben" }, { type: "list" as const, items: tasks }]
      : []),
    ...(needs.length > 0
      ? [{ type: "heading" as const, text: "Anforderungen" }, { type: "list" as const, items: needs }]
      : []),
  ];

  return (
    <section aria-labelledby="helper" className={cardStyle}>
      <h2 id="helper" className="text-xl font-semibold">
        This German post in short
      </h2>
      <p className="mt-2 max-w-2xl">{summarize(job)}</p>
      <h3 className="mt-4 font-semibold">How much German</h3>
      <p className="mt-1 max-w-2xl">
        {level}
        {phrase && (
          <>
            {" "}
            The post says: <q lang="de">{phrase}</q>
          </>
        )}
      </p>
      <div className="mt-4">
        <JobText
          blocks={blocks}
          language="de"
          emptyText="The app found no clear list of tasks and requirements. Read the whole post below."
        />
      </div>
    </section>
  );
}
