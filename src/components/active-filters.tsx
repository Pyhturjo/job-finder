import Link from "next/link";
import { activeFilters, type JobFilters, jobsUrl } from "@/lib/job-filters";
import {
  languageLabels, postedLabels, showLabels, sourceLabels, statusLabels, workplaceLabels,
} from "@/lib/labels";
import { focusStyle, linkStyle } from "./styles";

function describeFilter(key: keyof JobFilters, filters: JobFilters): string {
  const { german, language, workplace } = filters;
  switch (key) {
    case "posted":
      return filters.posted ? postedLabels[filters.posted] : "";
    case "show":
      return showLabels[filters.show];
    case "status":
      return filters.status ? `Status: ${statusLabels[filters.status]}` : "";
    case "workplace":
      if (!workplace) return "";
      return workplace === "unknown" ? "Workplace not stated" : workplaceLabels[workplace];
    case "german":
      if (german === "none") return "No German needed";
      return german === "unknown" ? "German not stated" : `German up to ${german}`;
    case "language":
      return language ? `Post: ${languageLabels[language]}` : "";
    case "hours":
      return `Up to ${filters.hours} h/week`;
    case "source":
      return filters.source ? sourceLabels[filters.source] : "";
    case "fit":
      return "Fits my settings";
    default:
      return String(filters[key]);
  }
}

// The filters that are on, each with a way to switch it off.
export function ActiveFilters({ filters }: { filters: JobFilters }) {
  const active = activeFilters(filters);
  if (active.length === 0) return null;

  return (
    <ul aria-label="Filters that are on" className="mb-3 flex flex-wrap items-center gap-2">
      {active.map((key) => {
        const label = describeFilter(key, filters);
        return (
          <li key={key}>
            <Link
              href={jobsUrl({ ...filters, [key]: undefined, page: 1 })}
              aria-label={`Remove filter: ${label}`}
              className={`flex min-h-9 items-center gap-2 rounded-full bg-brand px-3 text-sm font-medium text-white hover:bg-brand-dark ${focusStyle}`}
            >
              {label}
              <span aria-hidden="true">×</span>
            </Link>
          </li>
        );
      })}
      <li>
        <Link
          href={jobsUrl({ q: filters.q, sort: filters.sort })}
          className={`px-2 text-sm ${linkStyle}`}
        >
          Clear all
        </Link>
      </li>
    </ul>
  );
}
