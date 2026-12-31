import type { Metadata } from "next";
import { AddJobForm } from "@/components/add-job-form";
import { PageFrame } from "@/components/page-frame";
import { SearchElsewhere } from "@/components/search-elsewhere";
import { cardStyle } from "@/components/styles";
import { getProfile } from "@/server/profile";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Add a job" };

export default async function AddJobPage() {
  const { cities } = await getProfile(await getPageDb());

  return (
    <PageFrame
      title="Add a job"
      intro="Copy a job from LinkedIn, Indeed or any other page. The hours, German level and skills are read from the text."
    >
      <div className="grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        <SearchElsewhere cities={cities} />
        <section aria-labelledby="copy" className={cardStyle}>
          <h2 id="copy" className="mb-4 text-xl font-semibold">
            2. Copy the job here
          </h2>
          <AddJobForm />
        </section>
      </div>
    </PageFrame>
  );
}
