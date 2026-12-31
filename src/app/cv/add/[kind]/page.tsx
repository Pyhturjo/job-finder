import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CvForm } from "@/components/cv-form";
import { PageFrame } from "@/components/page-frame";
import { cardStyle } from "@/components/styles";
import { cvKinds } from "@/db/schema";
import { cvParts } from "@/lib/cv";
import { getCv } from "@/server/cv";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Add to my CV" };

export default async function AddCvEntryPage({ params }: PageProps<"/cv/add/[kind]">) {
  const { kind: name } = await params;
  const kind = cvKinds.find((known) => known === name);
  if (!kind) notFound();

  // There is only one text about you, so a second one opens the first.
  if (kind === "summary") {
    const [summary] = (await getCv(await getPageDb())).summary;
    if (summary) redirect(`/cv/${summary.id}`);
  }

  return (
    <PageFrame title={cvParts[kind].add} intro={cvParts[kind].help}>
      <div className={`max-w-3xl ${cardStyle}`}>
        <CvForm kind={kind} />
      </div>
    </PageFrame>
  );
}
