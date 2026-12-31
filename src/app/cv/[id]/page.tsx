import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CvForm } from "@/components/cv-form";
import { PageFrame } from "@/components/page-frame";
import { cardStyle, dangerButtonStyle } from "@/components/styles";
import { cvParts } from "@/lib/cv";
import { getCvItem } from "@/server/cv";
import { getPageDb } from "@/server/request-db";
import { removeCvEntry } from "../actions";

export const metadata: Metadata = { title: "Edit my CV" };

export default async function EditCvEntryPage({ params }: PageProps<"/cv/[id]">) {
  const { id } = await params;
  // The largest number the id column can hold has ten digits.
  const item = /^\d{1,9}$/.test(id) ? await getCvItem(await getPageDb(), Number(id)) : null;
  if (!item) notFound();

  return (
    <PageFrame title={`Edit: ${item.title}`} intro={cvParts[item.kind].help}>
      <div className={`max-w-3xl ${cardStyle}`}>
        <CvForm kind={item.kind} item={item} />
      </div>
      <details className="mt-5 max-w-3xl">
        <summary className="w-fit font-medium">Delete this entry</summary>
        <form action={removeCvEntry} className="mt-3">
          <input type="hidden" name="kind" value={item.kind} />
          <input type="hidden" name="itemId" value={item.id} />
          <p className="mb-3">You can&apos;t undo this.</p>
          <button type="submit" className={dangerButtonStyle}>
            Delete
          </button>
        </form>
      </details>
    </PageFrame>
  );
}
