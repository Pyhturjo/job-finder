import { Suspense } from "react";
import { DatabaseStatus } from "@/components/database-status";
import { FetchJobsForm } from "@/components/fetch-jobs-form";
import { MyApplications, NewestJobs } from "@/components/home-lists";
import { requireLogin } from "@/server/auth";

export default async function HomePage() {
  await requireLogin();
  return (
    <main className="pb-12">
      <div className="bg-brand text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <h1 className="mb-5 text-lg font-medium">Working student software jobs in Germany</h1>
          <Suspense fallback={<p>Opening the database...</p>}>
            <DatabaseStatus />
          </Suspense>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5 lg:order-last">
          <FetchJobsForm />
          <Suspense>
            <MyApplications />
          </Suspense>
        </div>
        <Suspense fallback={<p className="text-muted">Loading the newest jobs...</p>}>
          <NewestJobs />
        </Suspense>
      </div>
    </main>
  );
}
