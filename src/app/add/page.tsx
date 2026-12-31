import type { Metadata } from "next";
import { AddJobForm } from "@/components/add-job-form";
import { PageFrame } from "@/components/page-frame";
import { SearchElsewhere } from "@/components/search-elsewhere";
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
      <SearchElsewhere cities={cities} />
      <h2 className="mb-3 text-xl font-semibold">2. Copy the job here</h2>
      <AddJobForm />
    </PageFrame>
  );
}
