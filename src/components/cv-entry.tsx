import { type CvInput, type CvKind, formatPeriod, levelLabels } from "@/lib/cv";
import { linkStyle } from "./styles";

// One entry of the CV, the way you read it.
export function CvEntry({ item }: { item: CvInput & { kind: CvKind } }) {
  const period = formatPeriod(item.startMonth, item.endMonth);
  const isSummary = item.kind === "summary";

  return (
    <div className="min-w-0">
      {!isSummary && <h3 className="font-semibold break-words">{item.title}</h3>}
      {(item.organisation || period || item.level) && (
        <p className="break-words text-muted">
          {[item.organisation, period, item.level && levelLabels[item.level]]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      {isSummary ? (
        <p className="max-w-prose break-words">{item.details.join(" ")}</p>
      ) : (
        <ul className="mt-2 max-w-prose list-disc space-y-1 pl-5 empty:hidden">
          {item.details.map((detail, index) => (
            <li key={index} className="break-words">
              {detail}
            </li>
          ))}
        </ul>
      )}
      {item.skills.length > 0 && (
        <ul aria-label="Skills" className="mt-3 flex flex-wrap gap-2">
          {item.skills.map((skill) => (
            <li
              key={skill}
              className="rounded-md bg-brand-soft px-2 py-1 text-sm font-medium text-brand-dark"
            >
              {skill}
            </li>
          ))}
        </ul>
      )}
      {item.links.map((link) => (
        <p key={link} className="mt-2">
          <a href={link} target="_blank" rel="noreferrer" className={`break-all ${linkStyle}`}>
            {link.replace("https://", "")}
          </a>
        </p>
      ))}
    </div>
  );
}
