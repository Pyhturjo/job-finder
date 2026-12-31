"use client";

import { PageFrame } from "@/components/page-frame";
import { buttonStyle } from "@/components/styles";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <PageFrame title="Something went wrong">
      <p role="alert" className="max-w-2xl">
        This page could not be loaded. If the app is open in a second window, close that
        window first, because the local database can be opened only once. The window that
        runs the app shows more details.
      </p>
      <button type="button" onClick={reset} className={`mt-4 ${buttonStyle}`}>
        Try again
      </button>
    </PageFrame>
  );
}
