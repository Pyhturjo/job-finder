import Form from "next/form";
import Link from "next/link";
import { applicationStatuses, jobSources, languageLevels } from "@/db/schema";
import { countActiveFilters, hourFilters, type JobFilters } from "@/lib/job-filters";
import { sourceLabels, statusLabels, workplaceLabels } from "@/lib/labels";
import { Icon } from "./icons";
import { QuickFilters } from "./quick-filters";
import { buttonStyle, cardStyle, fieldStyle, focusStyle, labelStyle, linkStyle } from "./styles";

type Option = readonly [value: string, label: string];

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

const showOptions: Option[] = [
  ["software", "Student software jobs"],
  ["student", "All student jobs"],
  ["internship", "Internships"],
  ["all", "All jobs"],
  ["hidden", "Jobs I have hidden"],
];
const workplaceOptions: Option[] = [...Object.entries(workplaceLabels), ["unknown", "Not stated"]];
const germanOptions: Option[] = [
  ["none", "Not required"],
  ...languageLevels.map((level) => [level, `Up to ${level}, or not stated`] as const),
  ["unknown", "Not stated"],
];

export function JobFilterForm({
  filters,
  cities,
  skills,
}: {
  filters: JobFilters;
  cities: string[];
  skills: string[];
}) {
  // Keep a chosen city or skill in the menu, also when no job has it now.
  const withChosen = (names: string[], chosen: string | undefined): Option[] =>
    (chosen && !names.includes(chosen) ? [chosen, ...names] : names).map((name) => [name, name]);
  const active = countActiveFilters(filters);

  return (
    <Form action="/jobs" key={JSON.stringify(filters)}>
      <div className="mb-3 flex items-end gap-2">
        <label className="min-w-0 grow">
          <span className="sr-only">Search in title, company and text</span>
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search in title, company and text"
            className={`${fieldStyle} mt-0`}
          />
        </label>
        <button type="submit" className={buttonStyle}>
          <Icon name="search" />
          <span className="max-sm:sr-only">Search</span>
        </button>
      </div>

      <QuickFilters filters={filters} />

      <details className="mt-3">
        <summary
          className={`flex min-h-10 w-fit items-center gap-2 text-sm font-medium ${focusStyle}`}
        >
          <Icon name="filter" className="size-4" />
          All filters{active > 0 && ` (${active} active)`}
        </summary>
        <div className={`mt-2 ${cardStyle}`}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Choice name="show" label="Show" value={filters.show} options={showOptions} any={null} />
            <Choice
              name="status"
              label="Status"
              value={filters.status}
              options={applicationStatuses.map((status) => [status, statusLabels[status]])}
            />
            <Choice
              name="city"
              label="City"
              value={filters.city}
              options={withChosen(cities, filters.city)}
            />
            <Choice name="german" label="German level" value={filters.german} options={germanOptions} />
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
              name="source"
              label="Source"
              value={filters.source}
              options={jobSources.map((source) => [source, sourceLabels[source]])}
            />
            <Choice
              name="workplace"
              label="Workplace"
              value={filters.workplace}
              options={workplaceOptions}
            />
          </div>
          <label className="mt-3 flex w-fit items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-brand" name="fit" value="yes" defaultChecked={filters.fit === "yes"} />
            Only jobs that fit my settings
          </label>
          <label className="mt-2 flex w-fit items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-brand" name="old" value="yes" defaultChecked={filters.old === "yes"} />
            Also posts older than 60 days
          </label>
          <div className="mt-3 flex items-center gap-4">
            <button type="submit" className={buttonStyle}>
              Use filters
            </button>
            <Link href="/jobs" className={`text-sm ${linkStyle}`}>
              Clear all
            </Link>
          </div>
        </div>
      </details>
    </Form>
  );
}
