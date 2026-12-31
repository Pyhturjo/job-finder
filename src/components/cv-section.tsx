import Link from "next/link";
import { moveCvEntry } from "@/app/cv/actions";
import { type CvKind, cvParts, formatPeriod, levelLabels } from "@/lib/cv";
import type { CvItem } from "@/server/cv";
import { Icon } from "./icons";
import { cardStyle, focusStyle, linkStyle, quietButtonStyle } from "./styles";

function MoveButton({
  item,
  step,
  isOff,
}: {
  item: CvItem;
  step: "up" | "down";
  isOff: boolean;
}) {
  return (
    <form action={moveCvEntry}>
      <input type="hidden" name="itemId" value={item.id} />
      <input type="hidden" name="step" value={step} />
      <button
        type="submit"
        disabled={isOff}
        aria-label={`Move ${item.title} ${step}`}
        className={`grid size-11 place-items-center rounded-lg text-muted hover:bg-page hover:text-ink disabled:opacity-30 ${focusStyle}`}
      >
        <Icon name={step} className="size-4" />
      </button>
    </form>
  );
}

function CvEntry({ item }: { item: CvItem }) {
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

export function CvSection({ kind, items }: { kind: CvKind; items: CvItem[] }) {
  const part = cvParts[kind];
  // There is only one text about you.
  const canAdd = kind !== "summary" || items.length === 0;

  return (
    <section id={kind} aria-labelledby={`${kind}-heading`} className={`scroll-mt-4 ${cardStyle}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${kind}-heading`} className="text-xl font-semibold">
          {part.heading}
        </h2>
        {canAdd && (
          <Link href={`/cv/add/${kind}`} className={quietButtonStyle}>
            <Icon name="add" className="size-4" />
            {part.add}
          </Link>
        )}
      </div>
      {items.length === 0 && <p className="mt-2 max-w-prose text-muted">{part.help}</p>}
      <ul className="divide-y divide-line">
        {items.map((item, index) => (
          <li key={item.id} className="flex flex-col gap-3 py-4 last:pb-0 sm:flex-row sm:justify-between">
            <CvEntry item={item} />
            <div className="flex shrink-0 items-start gap-1">
              {items.length > 1 && (
                <>
                  <MoveButton item={item} step="up" isOff={index === 0} />
                  <MoveButton item={item} step="down" isOff={index === items.length - 1} />
                </>
              )}
              <Link
                href={`/cv/${item.id}`}
                aria-label={`Edit ${item.title}`}
                className={quietButtonStyle}
              >
                Edit
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
