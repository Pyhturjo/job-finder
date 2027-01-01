import type { CvDraft } from "./find-entries";

type Known = { id: number; title: string; organisation: string | null };

const clean = (text: string | null | undefined) =>
  (text ?? "").toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();

// Finds the entry of your CV that a new one would repeat. You may have had the
// same job title at two companies, so the company counts too.
export function findSame(draft: CvDraft, items: Known[]): number | null {
  if (draft.kind === "summary") return items[0]?.id ?? null;
  const { title, organisation } = draft.values;
  const same = items.find(
    (item) =>
      clean(item.title) === clean(title) &&
      (!item.organisation || !organisation || clean(item.organisation) === clean(organisation)),
  );
  return same?.id ?? null;
}
