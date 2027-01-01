import type { Metadata } from "next";
import { CvUpload } from "@/components/cv-upload";
import { PageFrame } from "@/components/page-frame";
import { requireLogin } from "@/server/auth";

export const metadata: Metadata = { title: "Upload my CV" };

export default async function ImportCvPage() {
  await requireLogin();
  return (
    <PageFrame
      title="Upload my CV"
      intro="Choose your CV, check what the app found, then save. Nothing is added before you save."
    >
      <CvUpload />
    </PageFrame>
  );
}
