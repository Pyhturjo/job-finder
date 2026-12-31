import { Suspense } from "react";
import { BuildProgress } from "@/components/build-progress";
import { DatabaseStatus } from "@/components/database-status";
import { FetchJobsForm } from "@/components/fetch-jobs-form";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Job Finder</h1>
      <p className="mt-3 text-slate-700">
        Finds working student (Werkstudent) software jobs in Germany.
      </p>

      <div className="mt-6">
        <Suspense fallback={<p>Opening the database...</p>}>
          <DatabaseStatus />
        </Suspense>
      </div>

      <FetchJobsForm />
      <BuildProgress />
    </main>
  );
}
