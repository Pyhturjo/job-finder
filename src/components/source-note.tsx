import type { JobSource } from "@/lib/labels";
import { sourceLabels } from "@/lib/labels";
import { linkStyle } from "./styles";

const boards: JobSource[] = ["arbeitnow", "arbeitsagentur", "adzuna"];

// Says which job board a job came from. Adzuna's rules ask for a link to Adzuna
// with a minimum size next to every one of its jobs.
export function SourceNote({ source, url }: { source: JobSource; url: string | null }) {
  if (!boards.includes(source) || !url) return null;
  if (source === "adzuna") {
    return (
      <>
        {" · "}
        <a
          href="https://www.adzuna.de"
          target="_blank"
          rel="noreferrer"
          className={`inline-block min-h-6 min-w-30 ${linkStyle}`}
        >
          Jobs by Adzuna
        </a>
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
