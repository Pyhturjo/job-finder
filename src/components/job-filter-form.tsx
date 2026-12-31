import Form from "next/form";
import { applicationStatuses, jobSources, languageLevels } from "@/db/schema";
import {
  hourFilters, type JobFilters, languageFilters, postedFilters, shownJobs, workplaceFilters,
} from "@/lib/job-filters";
import {
  languageLabels, postedLabels, showLabels, sourceLabels, statusLabels, workplaceLabels,
} from "@/lib/labels";
import { MAX_AGE_DAYS } from "@/server/job-age";
import type { FilterCounts } from "@/server/jobs";
import { FilterLinks } from "./filter-links";
import { Icon } from "./icons";
import { buttonStyle, cardStyle, fieldStyle, labelStyle } from "./styles";

type Option = readonly [value: string, label: string];

// The search box stands above the list and the menus stand beside it. This name
// connects them, so that one press sends both.
const FORM_ID = "job-filters";

function Choice({
  name,
  label,
  value,
  options,
  any = "Any",
}: {
  name: string;
  label: string;
  value: string | undefined;
  options: readonly Option[];
  any?: string | null;
}) {
  return (
    <label className={labelStyle}>
      {label}
      <select name={name} defaultValue={value ?? ""} className={`${fieldStyle} font-normal`}>
        {any !== null && <option value="">{any}</option>}
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

const germanOptions: Option[] = [
  ["none", "Not required"],
  ...languageLevels.map((level) => [level, `Up to ${level}, or not stated`] as const),
  ["unknown", "Not stated"],
];

export function JobSearch({ filters }: { filters: JobFilters }) {
  return (
    <div className="flex items-end gap-2">
      <label className="min-w-0 grow">
        <span className="sr-only">Search in title, company and text</span>
        <input
          key={filters.q}
          type="search"
          name="q"
          form={FORM_ID}
          defaultValue={filters.q}
          placeholder="Search in title, company and text"
          className={`${fieldStyle} mt-0`}
        />
      </label>
      <button type="submit" form={FORM_ID} className={buttonStyle}>
        <Icon name="search" />
        <span className="max-sm:sr-only">Search</span>
      </button>
    </div>
  );
}

export function JobFilterForm({
  filters,
  counts,
  cities,
  skills,
}: {
  filters: JobFilters;
  counts: FilterCounts;
  cities: string[];
  skills: string[];
}) {
  // Keep a chosen city or skill in the menu, also when no job has it now.
  const withChosen = (names: string[], chosen: string | undefined): Option[] =>
    (chosen && !names.includes(chosen) ? [chosen, ...names] : names).map((name) => [name, name]);

  return (
    <div className={`space-y-5 ${cardStyle}`}>
      <FilterLinks
        title="Posted"
        filters={filters}
        choices={[...postedFilters.slice(0, -1), undefined, "any" as const].map((posted) => ({
          label: posted ? postedLabels[posted] : `Last ${MAX_AGE_DAYS} days`,
          change: { posted },
          isOn: filters.posted === posted,
          total: counts.posted[posted ?? "usual"],
        }))}
      />
      <FilterLinks
        title="Workplace"
        filters={filters}
        choices={workplaceFilters.map((workplace) => ({
          label: workplace === "unknown" ? "Not stated" : workplaceLabels[workplace],
          change: { workplace: filters.workplace === workplace ? undefined : workplace },
          isOn: filters.workplace === workplace,
          total: counts.workplace[workplace],
        }))}
      />
      <Form id={FORM_ID} action="/jobs" key={JSON.stringify(filters)} className="space-y-4">
        {/* The filters above are links, so the form has to take them along. */}
        {(["posted", "workplace", "sort"] as const).map(
          (name) =>
            filters[name] && <input key={name} type="hidden" name={name} value={filters[name]} />,
        )}
        <Choice name="german" label="German level" value={filters.german} options={germanOptions} />
        <Choice
          name="city"
          label="City"
          value={filters.city}
          options={withChosen(cities, filters.city)}
        />
        <Choice
          name="hours"
          label="Hours a week"
          value={filters.hours}
          options={hourFilters.map((hours) => [hours, `I can work up to ${hours}`])}
        />
        <Choice
          name="skill"
          label="Skill"
          value={filters.skill}
          options={withChosen(skills, filters.skill)}
        />
        <Choice
          name="language"
          label="Language of the post"
          value={filters.language}
          options={languageFilters.map((language) => [language, languageLabels[language]])}
        />
        <Choice
          name="status"
          label="My status"
          value={filters.status}
          options={applicationStatuses.map((status) => [status, statusLabels[status]])}
        />
        <Choice
          name="source"
          label="Found on"
          value={filters.source}
          options={jobSources.map((source) => [source, sourceLabels[source]])}
        />
        <Choice
          name="show"
          label="Kind of job"
          value={filters.show}
          options={shownJobs.map((show) => [show, showLabels[show]])}
          any={null}
        />
        <label className="flex w-fit items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="fit"
            value="yes"
            defaultChecked={filters.fit === "yes"}
            className="size-4 accent-brand"
          />
          Only jobs that fit my settings
        </label>
        <button type="submit" className={`w-full ${buttonStyle}`}>
          Show jobs
        </button>
      </Form>
    </div>
  );
}
