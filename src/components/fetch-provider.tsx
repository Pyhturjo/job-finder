"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { fetchJobs, fetchJobsIfDue } from "@/app/actions";
import type { FetchStatus } from "@/server/fetch-run";
import { Icon } from "./icons";

const focusStyle = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const ASK_AGAIN_MS = 5000;

type Fetching = { status: FetchStatus | null; start: () => void };
const FetchContext = createContext<Fetching>({ status: null, start: () => {} });
export const useFetching = () => useContext(FetchContext);

const readStatus = async (): Promise<FetchStatus> => {
  const answer = await fetch("/fetch-status", { cache: "no-store" });
  if (!answer.ok) throw new Error(`The status could not be read: ${answer.status}`);
  return answer.json();
};

// Gets new jobs by itself when you open the app and the last run is old. It is
// around every page, so the run goes on while you look at other pages.
export function FetchProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const isLoginPage = usePathname() === "/login";
  const [status, setStatus] = useState<FetchStatus | null>(null);
  const [isNewsOpen, setIsNewsOpen] = useState(false);
  const wasRunning = useRef(false);
  const isRunning = status?.isRunning ?? false;

  async function update() {
    try {
      const next = await readStatus();
      if (wasRunning.current && !next.isRunning) {
        setIsNewsOpen(true);
        router.refresh();
      }
      wasRunning.current = next.isRunning;
      setStatus(next);
    } catch {
      // The app was stopped or is starting. The next question may work.
      setStatus((old) => old && { ...old });
    }
  }
  const begin = async (action: () => Promise<void>) => {
    await action().catch(() => {});
    await update();
  };

  useEffect(() => {
    if (!isLoginPage) void begin(fetchJobsIfDue);
    // When the app opens, and after the login.
  }, [isLoginPage]);
  useEffect(() => {
    if (!isRunning || isLoginPage) return;
    const timer = setTimeout(update, ASK_AGAIN_MS);
    return () => clearTimeout(timer);
  });

  const total = status?.results?.reduce((sum, result) => sum + result.new, 0) ?? 0;
  return (
    <FetchContext value={{ status, start: () => void begin(fetchJobs) }}>
      <div role="status">
        {!isLoginPage && (isRunning || (isNewsOpen && status?.results)) && (
          <p className="flex flex-wrap items-center justify-center gap-x-2 border-b border-line bg-brand-soft px-4 py-2 text-center text-sm text-ink">
            {isRunning ? (
              <>
                <Icon name="refresh" className="size-4 motion-safe:animate-spin" />
                Looking for new jobs. You can use the app in the meantime.
              </>
            ) : (
              <>
                {total === 0 ? "No new jobs this time." : `${total} new ${total === 1 ? "job" : "jobs"} saved.`}
                {total > 0 && (
                  <Link
                    href="/jobs"
                    onClick={() => setIsNewsOpen(false)}
                    className={`font-semibold underline underline-offset-4 ${focusStyle}`}
                  >
                    See the newest student software jobs
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setIsNewsOpen(false)}
                  className={`min-h-8 px-2 font-semibold underline underline-offset-4 ${focusStyle}`}
                >
                  Close
                </button>
              </>
            )}
          </p>
        )}
      </div>
      {children}
    </FetchContext>
  );
}
