"use client";

import { useActionState } from "react";
import { fetchJobs, type FetchState } from "@/app/actions";
import { FetchSummary } from "./fetch-summary";

export function FetchJobsForm() {
  const [state, action, isRunning] = useActionState<FetchState>(fetchJobs, null);

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
      <form action={action}>
        <button
          type="submit"
          disabled={isRunning}
          className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:bg-slate-500"
        >
          {isRunning ? "Fetching jobs..." : "Fetch jobs"}
        </button>
      </form>

      <div aria-live="polite" className="mt-4">
        {isRunning && (
          <p className="text-sm text-slate-600">
            This can take up to a minute. Please keep this page open.
          </p>
        )}
        {!isRunning && !state && (
          <p className="text-sm text-slate-600">
            Gets the newest jobs from Arbeitnow and saves the ones in Germany.
          </p>
        )}
        {!isRunning && state && "result" in state && <FetchSummary result={state.result} />}
        {!isRunning && state && "failed" in state && (
          <p role="alert" className="text-red-700">
            The jobs could not be saved. Close other windows that run this app, then
            start it again.
          </p>
        )}
      </div>

      <p className="mt-4 text-sm text-slate-600">
        Jobs come from{" "}
        <a href="https://www.arbeitnow.com" className="underline">
          Arbeitnow
        </a>
        .
      </p>
    </section>
  );
}
