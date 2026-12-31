import type { Metadata } from "next";
import { AddJobForm } from "@/components/add-job-form";
import { PageFrame } from "@/components/page-frame";

export const metadata: Metadata = { title: "Add a job" };

export default function AddJobPage() {
  return (
    <PageFrame
      title="Add a job"
      intro="Copy a job from LinkedIn, Indeed or any other page. The hours, German level and skills are read from the text."
    >
      <AddJobForm />
    </PageFrame>
  );
}
