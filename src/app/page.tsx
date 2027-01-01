import Link from "next/link";
import { Suspense } from "react";
import { DatabaseStatus } from "@/components/database-status";
import { FetchJobsForm } from "@/components/fetch-jobs-form";
import { NewestJobs } from "@/components/home-lists";
import { cardStyle, linkStyle } from "@/components/styles";
import { requireLogin } from "@/server/auth";
import { canFetchHere } from "@/server/fetch-run";

const more = [
  { href: "/companies", name: "Follow a company" },
  { href: "/add", name: "Add a job from another website" },
  { href: "/cities", name: "Compare cities" },
];

export default async function HomePage() {
  await requireLogin();
  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-12">
      <h1 className="mb-6 text-3xl font-bold tracking-tight md:text-4xl">
        Working student{" "}
        <span className="rounded-lg bg-brand px-2 text-white">software jobs</span> in Germany
      </h1>
      <Suspense fallback={<p>Opening the database...</p>}>
        <DatabaseStatus />
      </Suspense>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <Suspense fallback={<p className="text-muted">Loading the newest jobs...</p>}>
          <NewestJobs />
        </Suspense>
        <div className="space-y-5 lg:pt-11">
          {canFetchHere() && <FetchJobsForm />}
          <nav aria-label="More" className={cardStyle}>
            <h2 className="text-lg font-semibold">More ways to find jobs</h2>
            <ul className="mt-2 space-y-2">
              {more.map(({ href, name }) => (
                <li key={href}>
                  <Link href={href} className={linkStyle}>
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </main>
  );
}
