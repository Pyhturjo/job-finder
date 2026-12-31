import Link from "next/link";
import { type JobFilters, jobsUrl } from "@/lib/job-filters";
import { workplaceLabels } from "@/lib/labels";
import { focusStyle } from "./styles";

// The filters you need most. One tap turns a filter on, and one more tap turns
// it off again.
export function QuickFilters({ filters }: { filters: JobFilters }) {
  const chips: { name: string; isOn: boolean; change: Partial<JobFilters> }[] = [
    ...(["remote", "hybrid", "onsite"] as const).map((workplace) => ({
      name: workplaceLabels[workplace],
      isOn: filters.workplace === workplace,
      change: { workplace },
    })),
    { name: "No German needed", isOn: filters.german === "none", change: { german: "none" } },
    { name: "Fits my settings", isOn: filters.fit === "yes", change: { fit: "yes" } },
    { name: "Saved by me", isOn: filters.status === "saved", change: { status: "saved" } },
  ];

  return (
    <ul aria-label="Quick filters" className="flex flex-wrap gap-2">
      {chips.map(({ name, isOn, change }) => {
        const off = Object.fromEntries(Object.keys(change).map((key) => [key, undefined]));
        return (
          <li key={name}>
            <Link
              href={jobsUrl({ ...filters, ...(isOn ? off : change), page: 1 })}
              aria-current={isOn ? "true" : undefined}
              className={`flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors ${focusStyle} ${
                isOn
                  ? "border-brand bg-brand text-white hover:bg-brand-dark"
                  : "border-slate-400 bg-white hover:border-brand hover:text-brand"
              }`}
            >
              {name}
              {isOn && <span aria-hidden="true">&nbsp;&nbsp;×</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
