import type { Metadata } from "next";
import { CvUpload } from "@/components/cv-upload";
import { PageFrame } from "@/components/page-frame";

export const metadata: Metadata = { title: "Upload my CV" };

export default function ImportCvPage() {
  return (
    <PageFrame
      title="Upload my CV"
      intro="Choose your CV, check what the app found, then save. Nothing is added before you save."
    >
      <CvUpload />
    </PageFrame>
  );
}
