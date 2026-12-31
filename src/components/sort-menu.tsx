"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { type JobFilters, jobsUrl, sortOrders } from "@/lib/job-filters";
import { sortLabels } from "@/lib/labels";
import { focusStyle } from "./styles";

// Changes the order of the list as soon as you choose one.
export function SortMenu({ filters }: { filters: JobFilters }) {
  const router = useRouter();
  const [isLoading, startLoading] = useTransition();

  return (
    <label className="flex items-center gap-2 text-sm">
      Sort
      <select
        value={filters.sort}
        disabled={isLoading}
        onChange={(event) => {
          const sort = event.target.value as JobFilters["sort"];
          startLoading(() => router.push(jobsUrl({ ...filters, sort, page: 1 })));
        }}
        className={`min-h-10 rounded-lg border border-slate-400 bg-white px-2 font-medium ${focusStyle}`}
      >
        {sortOrders.map((sort) => (
          <option key={sort} value={sort}>
            {sortLabels[sort]}
          </option>
        ))}
      </select>
    </label>
  );
}
