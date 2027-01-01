"use client";

import { githubListPage } from "@/lib/labels";
import { useFetching } from "./fetch-provider";
import { FetchSummary } from "./fetch-summary";
import { Icon } from "./icons";
import { buttonStyle, cardStyle, hintStyle, linkStyle } from "./styles";

export function FetchJobsForm() {
  const { status, start } = useFetching();
  const isRunning = status?.isRunning ?? false;

  return (
    <section aria-labelledby="fetch" className={cardStyle}>
      <h2 id="fetch" className="mb-3 text-lg font-semibold">
        Get new jobs
      </h2>
      <button type="button" onClick={start} disabled={isRunning} className={`w-full ${buttonStyle}`}>
        <Icon name="refresh" className={isRunning ? "size-5 motion-safe:animate-spin" : "size-5"} />
        {isRunning ? "Fetching jobs..." : "Fetch jobs"}
      </button>

      <div className="mt-3 space-y-3">
        {isRunning ? (
          <p className={hintStyle}>
            This takes about 3 to 8 minutes. You can use the app, but don&apos;t stop it.
          </p>
        ) : (
          <>
            {status?.results && <FetchSummary results={status.results} />}
            {status?.hasFailed && (
              <p role="alert" className="text-red-700">
                The jobs could not be saved. Close other windows that run this app, then start it
                again.
              </p>
            )}
            <p className={hintStyle}>
              The app does this by itself when you open it and the last time was more than 12 hours
              ago. It asks Arbeitnow, the state job agency (Arbeitsagentur), workingstudentjobs.de, a{" "}
              <a href={githubListPage} target="_blank" rel="noreferrer" className={linkStyle}>
                job list on GitHub
              </a>{" "}
              and the companies you follow.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
