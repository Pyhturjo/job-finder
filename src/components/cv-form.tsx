"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveCvEntry } from "@/app/cv/actions";
import type { CvKind } from "@/lib/cv";
import { writeMonth } from "@/lib/months";
import type { CvItem } from "@/server/cv";
import { CvFields } from "./cv-fields";
import { buttonStyle, linkStyle } from "./styles";

function toValues(item: CvItem | undefined): Record<string, string> {
  return {
    title: item?.title ?? "",
    organisation: item?.organisation ?? "",
    startMonth: writeMonth(item?.startMonth ?? null),
    endMonth: writeMonth(item?.endMonth ?? null),
    details: item?.details.join("\n") ?? "",
    skills: item?.skills.join(", ") ?? "",
    links: item?.links.join("\n") ?? "",
    level: item?.level ?? "",
  };
}

export function CvForm({ kind, item }: { kind: CvKind; item?: CvItem }) {
  const [state, action, isSaving] = useActionState(saveCvEntry, null);
  const values = state?.values ?? toValues(item);

  return (
    <form action={action} key={JSON.stringify(state)} className="space-y-4">
      <input type="hidden" name="kind" value={kind} />
      {item && <input type="hidden" name="itemId" value={item.id} />}

      <CvFields kind={kind} values={values} errors={state?.errors} />

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={isSaving} className={buttonStyle}>
          {isSaving ? "Saving..." : "Save"}
        </button>
        <Link href={`/cv#${kind}`} className={linkStyle}>
          Cancel
        </Link>
        <p role="status" className="text-red-700">
          {!isSaving && state?.message}
        </p>
      </div>
    </form>
  );
}
