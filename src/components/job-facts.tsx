import type { ReactNode } from "react";
import { formatGerman, formatHours, type JobStatus, workplaceLabels } from "@/lib/labels";
import type { GermanResult } from "@/lib/parse/german-level";
import type { RawJob } from "@/lib/sources/types";
import { Icon, type IconName } from "./icons";

// The color of the German level: green is easy to get, red needs a lot.
function germanColor({ level }: GermanResult): string {
  if (level === null) return "bg-slate-200/70 text-slate-700";
  if (level === "none" || level === "A1" || level === "A2") return "bg-emerald-100 text-emerald-900";
  if (level === "B1" || level === "B2") return "bg-amber-100 text-amber-900";
  return "bg-rose-100 text-rose-900";
}

export const statusColors: Record<JobStatus, string> = {
  new: "bg-white text-ink border-slate-400",
  saved: "bg-brand-soft text-brand-dark border-brand",
  applied: "bg-sky-100 text-sky-900 border-sky-500",
  interviewing: "bg-amber-100 text-amber-900 border-amber-500",
  offer: "bg-emerald-100 text-emerald-900 border-emerald-600",
  rejected: "bg-slate-200 text-slate-700 border-slate-400",
  withdrawn: "bg-slate-200 text-slate-700 border-slate-400",
};

function Badge({ icon, color, children }: { icon: IconName; color: string; children: ReactNode }) {
  return (
    <li
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm ${color}`}
    >
      <Icon name={icon} className="size-4" />
      {children}
    </li>
  );
}

type Facts = {
  city: string | null;
  workplace: RawJob["workplace"];
  minHours: number | null;
  maxHours: number | null;
  germanLevel: GermanResult["level"];
  germanSource: GermanResult["source"];
};

// The facts that decide if a job is worth opening.
export function JobFacts({ job }: { job: Facts }) {
  const hours = formatHours(job.minHours, job.maxHours);
  const german: GermanResult = { level: job.germanLevel, source: job.germanSource };
  const plain = "bg-slate-200/70 text-slate-700";

  return (
    <ul className="flex flex-wrap gap-2">
      <Badge icon="city" color={plain}>
        {job.city ?? "City not stated"}
      </Badge>
      <Badge icon="home" color={plain}>
        {job.workplace ? workplaceLabels[job.workplace] : "Workplace not stated"}
      </Badge>
      <Badge icon="clock" color={plain}>
        {hours === "not stated" ? "Hours not stated" : hours}
      </Badge>
      <Badge icon="language" color={germanColor(german)}>
        German {formatGerman(german)}
      </Badge>
    </ul>
  );
}
