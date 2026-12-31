import type { JobSource } from "@/lib/labels";
import { sourceLabels } from "@/lib/labels";
import { linkStyle } from "./styles";

const boards: JobSource[] = ["arbeitnow", "arbeitsagentur", "workingstudentjobs", "githublist"];

// Says which job board a job came from.
export function SourceNote({ source, url }: { source: JobSource; url: string | null }) {
  if (!boards.includes(source) || !url) return null;
  return (
    <>
      {" · via "}
      <a href={url} target="_blank" rel="noreferrer" className={linkStyle}>
        {sourceLabels[source]}
      </a>
    </>
  );
}
