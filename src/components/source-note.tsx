import type { JobSource } from "@/lib/labels";
import { sourceLabels } from "@/lib/labels";
import { linkStyle } from "./styles";

const boards: JobSource[] = ["arbeitnow", "arbeitsagentur", "adzuna"];

// Adzuna's rules ask for this link next to every one of its jobs, with a size of
// at least 116 x 23 pixels.
export function AdzunaLink() {
  return (
    <a
      href="https://www.adzuna.de"
      target="_blank"
      rel="noreferrer"
      className={`inline-block min-h-6 min-w-30 ${linkStyle}`}
    >
      Jobs by Adzuna
    </a>
  );
}

// Says which job board a job came from.
export function SourceNote({ source, url }: { source: JobSource; url: string | null }) {
  if (!boards.includes(source) || !url) return null;
  if (source === "adzuna") {
    return (
      <>
        {" · "}
        <AdzunaLink />
      </>
    );
  }
  return (
    <>
      {" · via "}
      <a href={url} target="_blank" rel="noreferrer" className={linkStyle}>
        {sourceLabels[source]}
      </a>
    </>
  );
}
