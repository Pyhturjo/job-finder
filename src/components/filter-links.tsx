import Link from "next/link";
import { type JobFilters, jobsUrl } from "@/lib/job-filters";
import { focusStyle } from "./styles";

export type FilterChoice = {
  label: string;
  change: Partial<JobFilters>; // what a tap changes
  isOn: boolean;
  total?: number; // how many jobs you would see
};

// Choices that work with one tap. They are plain links, so the filter is in the
// page address and the back button works.
export function FilterLinks({
  title,
  filters,
  choices,
}: {
  title: string;
  filters: JobFilters;
  choices: FilterChoice[];
}) {
  return (
    <section>
      <h3 className="mb-1.5 text-sm font-semibold">{title}</h3>
      <ul className="-mx-2">
        {choices.map(({ label, change, isOn, total }) => (
          <li key={label}>
            <Link
              href={jobsUrl({ ...filters, ...change, page: 1 })}
              aria-current={isOn ? "true" : undefined}
              className={`flex min-h-10 items-center justify-between gap-3 rounded-lg px-2 text-sm lg:min-h-9 ${focusStyle} ${
                isOn
                  ? "bg-brand-soft font-semibold text-brand-dark"
                  : `hover:bg-page ${total === 0 ? "text-muted" : ""}`
              }`}
            >
              {label}
              {total !== undefined && (
                <span className="text-muted tabular-nums">
                  {total}
                  <span className="sr-only"> jobs</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
