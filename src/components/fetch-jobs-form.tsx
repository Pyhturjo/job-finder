"use client";

import { useActionState } from "react";
import { fetchJobs, type FetchState } from "@/app/actions";
import { githubListPage } from "@/lib/labels";
import { FetchSummary } from "./fetch-summary";
import { Icon } from "./icons";
import { buttonStyle, cardStyle, hintStyle, linkStyle } from "./styles";

export function FetchJobsForm() {
  const [state, action, isRunning] = useActionState<FetchState>(fetchJobs, null);

  return (
    <section aria-labelledby="fetch" className={cardStyle}>
      <h2 id="fetch" className="mb-3 text-lg font-semibold">
        Get new jobs
      </h2>
      <form action={action}>
        <button type="submit" disabled={isRunning} className={`w-full ${buttonStyle}`}>
          <Icon name="refresh" className={isRunning ? "size-5 motion-safe:animate-spin" : "size-5"} />
          {isRunning ? "Fetching jobs..." : "Fetch jobs"}
        </button>
      </form>

      <div aria-live="polite" className="mt-3">
        {isRunning && (
          <p className={hintStyle}>
            This takes about 3 to 8 minutes. Please keep this page open.
          </p>
        )}
        {!isRunning && !state && (
          <p className={hintStyle}>
            Gets new jobs from Arbeitnow, the state job agency (Arbeitsagentur),
            workingstudentjobs.de, a{" "}
            <a href={githubListPage} target="_blank" rel="noreferrer" className={linkStyle}>
              job list on GitHub
            </a>{" "}
            and the companies you follow.
          </p>
        )}
        {!isRunning && state && "results" in state && <FetchSummary results={state.results} />}
        {!isRunning && state && "failed" in state && (
          <p role="alert" className="text-red-700">
            The jobs could not be saved. Close other windows that run this app, then
            start it again.
          </p>
        )}
      </div>
    </section>
  );
}
