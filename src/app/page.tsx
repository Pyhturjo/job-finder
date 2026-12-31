import { Suspense } from "react";
import { DatabaseStatus } from "@/components/database-status";
import { FetchJobsForm } from "@/components/fetch-jobs-form";
import { PageFrame } from "@/components/page-frame";

export default function HomePage() {
  return (
    <PageFrame
      title="Working student software jobs in Germany"
      intro="Find jobs, check the hours and the German level, and keep track of your applications."
    >
      <Suspense fallback={<p>Opening the database...</p>}>
        <DatabaseStatus />
      </Suspense>
      <FetchJobsForm />
    </PageFrame>
  );
}
