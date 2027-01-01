import type { Metadata } from "next";
import Link from "next/link";
import { CvSection } from "@/components/cv-section";
import { Icon } from "@/components/icons";
import { PageFrame } from "@/components/page-frame";
import { buttonStyle, cardStyle, focusStyle, quietButtonStyle } from "@/components/styles";
import { cvKinds } from "@/db/schema";
import { cvParts } from "@/lib/cv";
import { jobsUrl } from "@/lib/job-filters";
import { getCv } from "@/server/cv";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "My CV" };

export default async function CvPage() {
  const cv = await getCv(await getPageDb());
  const filled = cvKinds.filter((kind) => cv[kind].length > 0).length;

  return (
    <PageFrame
      title="My CV"
      intro="Write down everything you have really done, once. The app compares it with every job, and it never adds anything that is not here."
    >
      <div className="mb-5 flex flex-wrap gap-3">
        {filled > 0 && (
          <Link href={jobsUrl({ sort: "match" })} className={buttonStyle}>
            <Icon name="jobs" className="size-4" />
            See my best matches
          </Link>
        )}
        <Link href="/cv/import" className={filled === 0 ? buttonStyle : quietButtonStyle}>
          <Icon name="up" className="size-4" />
          Upload my CV
        </Link>
        <Link href="/cv/contact" className={quietButtonStyle}>
          <Icon name="letter" className="size-4" />
          Name and contact details
        </Link>
      </div>
      <div className="grid gap-5 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start">
        <nav aria-label="Parts of the CV" className={`lg:sticky lg:top-4 ${cardStyle}`}>
          <p className="font-semibold">
            {filled} of {cvKinds.length} parts filled in
          </p>
          <ul className="-mx-2 mt-2 max-lg:grid max-lg:grid-cols-2">
            {cvKinds.map((kind) => {
              const total = cv[kind].length;
              return (
                <li key={kind}>
                  <a
                    href={`#${kind}`}
                    className={`flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm hover:bg-page ${focusStyle}`}
                  >
                    {total > 0 ? (
                      <Icon name="check" className="size-4 text-emerald-700" />
                    ) : (
                      <span className="size-4 rounded-full border border-slate-400" />
                    )}
                    {cvParts[kind].heading}
                    <span className="sr-only">{total > 0 ? "filled in" : "still empty"}</span>
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
            Your CV is saved only on this computer, in the <code>data</code> folder. It does not go
            to GitHub.
          </p>
        </nav>

        <div className="min-w-0 space-y-5">
          {cvKinds.map((kind) => (
            <CvSection key={kind} kind={kind} items={cv[kind]} />
          ))}
        </div>
      </div>
    </PageFrame>
  );
}
