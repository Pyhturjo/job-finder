import { formatGerman, formatHours, type JobStatus, workplaceLabels } from "@/lib/labels";
import type { GermanResult } from "@/lib/parse/german-level";
import type { RawJob } from "@/lib/sources/types";

export const statusColors: Record<JobStatus, string> = {
  new: "bg-white text-ink border-stone-400",
  saved: "bg-white text-ink border-ink",
  applied: "bg-ink text-white border-ink",
  interviewing: "bg-brand-soft text-ink border-brand",
  offer: "bg-brand text-white border-brand",
  rejected: "bg-stone-200 text-stone-700 border-stone-400",
  withdrawn: "bg-stone-200 text-stone-700 border-stone-400",
};

type Facts = {
  city: string | null;
  workplace: RawJob["workplace"];
  minHours: number | null;
  maxHours: number | null;
  germanLevel: GermanResult["level"];
  germanSource: GermanResult["source"];
};

// The facts that decide if a job is worth opening, as one line of text. A job
// without German is rare, so that fact stands out.
export function JobFacts({ job }: { job: Facts }) {
  const hours = formatHours(job.minHours, job.maxHours);
  const german: GermanResult = { level: job.germanLevel, source: job.germanSource };
  const facts = [
    job.city ?? "City not stated",
    job.workplace ? workplaceLabels[job.workplace] : "Workplace not stated",
    hours === "not stated" ? "Hours not stated" : hours,
  ];

  return (
    <ul className="flex flex-wrap [&>li:not(:last-child)]:after:mx-2 [&>li:not(:last-child)]:after:text-muted [&>li:not(:last-child)]:after:content-['·'/'']">
      {facts.map((fact) => (
        <li key={fact} className={fact.endsWith("not stated") ? "text-muted" : undefined}>
          {fact}
        </li>
      ))}
      <li className={german.level === "none" ? "rounded-sm bg-brand-soft px-1.5 font-semibold" : german.level === null ? "text-muted" : undefined}>
        German {formatGerman(german)}
      </li>
    </ul>
  );
}
