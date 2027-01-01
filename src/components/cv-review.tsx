"use client";

import { useState, useTransition } from "react";
import { type ImportDraft, saveCvImport } from "@/app/cv/import/actions";
import { cvKinds } from "@/db/schema";
import { type CvKind, cvParts, readCvForm } from "@/lib/cv";
import { writeMonth } from "@/lib/months";
import { CvEntry } from "./cv-entry";
import { CvFields } from "./cv-fields";
import { buttonStyle, cardStyle, fieldStyle, labelStyle, quietButtonStyle } from "./styles";

type Entry = ImportDraft & { id: number; isChosen: boolean; isOpen: boolean };

function problemsOf({ kind, values }: Entry): Record<string, string[] | undefined> {
  const problems: Record<string, string[]> = {};
  for (const issue of readCvForm(kind, values).error?.issues ?? []) {
    (problems[String(issue.path[0])] ??= []).push(issue.message);
  }
  return problems;
}
const hasProblem = (entry: Entry) => Object.keys(problemsOf(entry)).length > 0;

function ReviewCard({ entry, change }: { entry: Entry; change: (part: Partial<Entry>) => void }) {
  const { id, kind, values, note, sameAs, isChosen, isOpen } = entry;
  const input = readCvForm(kind, values);
  const name = kind === "summary" ? "About me" : values.title || "Entry without a name";
  const isKnown = sameAs !== null;

  return (
    <li className={`${cardStyle} ${isChosen ? "" : "bg-page"}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-11 min-w-0 items-center gap-3 font-medium">
          <input
            type="checkbox"
            checked={isChosen}
            onChange={(event) => change({ isChosen: event.target.checked })}
            className="size-5 shrink-0 accent-brand"
          />
          <span className="min-w-0">
            {isKnown ? "Replace the one in my CV" : "Add this"}
            <span className="sr-only">: {name}</span>
          </span>
        </label>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={`${isOpen ? "Close" : "Edit"} ${name}`}
          onClick={() => change({ isOpen: !isOpen })}
          className={quietButtonStyle}
        >
          {isOpen ? "Close" : "Edit"}
        </button>
      </div>
      {isKnown && (
        <p className="mt-1 text-sm text-muted">
          This is already in your CV. Tick the box only if the new text is better.
        </p>
      )}
      {isChosen && !input.success && (
        <p className="mt-1 text-sm text-red-700">Something is missing here. {!isOpen && "Choose Edit."}</p>
      )}
      {note && !values.level && <p className="mt-1 text-sm">{note}</p>}

      <div className="mt-3 border-t border-line pt-4">
        {isOpen ? (
          // Every field tells this box about its change.
          <div
            className="space-y-4"
            onChange={(event) => {
              const field = event.target as unknown as HTMLInputElement;
              if (field.name) change({ values: { ...values, [field.name]: field.value } });
            }}
          >
            <div>
              <label htmlFor={`${id}-kind`} className={labelStyle}>
                Part of the CV
              </label>
              <select
                id={`${id}-kind`}
                value={kind}
                onChange={(event) =>
                  // In another part it is a new entry.
                  change({ kind: event.target.value as CvKind, sameAs: null })
                }
                className={fieldStyle}
              >
                {cvKinds.map((other) => (
                  <option key={other} value={other}>
                    {cvParts[other].heading}
                  </option>
                ))}
              </select>
            </div>
            <CvFields kind={kind} values={values} errors={problemsOf(entry)} idPrefix={`${id}-`} />
          </div>
        ) : input.success ? (
          <CvEntry item={{ ...input.data, kind }} />
        ) : (
          <>
            <p className="font-semibold break-words">{name}</p>
            <p className="break-words text-muted">
              {[values.organisation, writeMonth(values.startMonth), writeMonth(values.endMonth)]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="max-w-prose break-words whitespace-pre-line">{values.details}</p>
          </>
        )}
      </div>
    </li>
  );
}

// Shows what was found in the file. Only the ticked entries are saved.
export function CvReview({
  fileName,
  drafts,
  leftOver,
}: {
  fileName: string;
  drafts: ImportDraft[];
  leftOver: string[];
}) {
  const [entries, setEntries] = useState<Entry[]>(() =>
    drafts.map((draft, id) => {
      const values = {
        ...draft.values,
        startMonth: writeMonth(draft.values.startMonth ?? null),
        endMonth: writeMonth(draft.values.endMonth ?? null),
      };
      const entry = { ...draft, values, id, isChosen: draft.sameAs === null, isOpen: false };
      return { ...entry, isOpen: entry.isChosen && hasProblem(entry) };
    }),
  );
  const [message, setMessage] = useState("");
  const [isSaving, startSaving] = useTransition();

  const change = (id: number, part: Partial<Entry>) => {
    setMessage("");
    setEntries((all) => all.map((entry) => (entry.id === id ? { ...entry, ...part } : entry)));
  };
  const chosen = entries.filter((entry) => entry.isChosen);
  const wrong = chosen.filter(hasProblem);

  const save = () => {
    if (wrong.length > 0) {
      setEntries((all) => all.map((entry) => (wrong.includes(entry) ? { ...entry, isOpen: true } : entry)));
      setMessage(
        wrong.length === 1
          ? "One entry needs something. Fill it in or untick it."
          : `${wrong.length} entries need something. Fill them in or untick them.`,
      );
      return;
    }
    startSaving(async () => {
      const problem = await saveCvImport(
        chosen.map(({ kind, values, sameAs }) => ({ kind, values, replaces: sameAs })),
      );
      if (problem) setMessage(problem);
    });
  };

  return (
    <>
      <div role="status">
        <h2 className="text-xl font-semibold">
          {entries.length} {entries.length === 1 ? "entry" : "entries"} found
        </h2>
        <p className="mt-1 max-w-prose break-words text-muted">
          From {fileName}. The app sorts the text with fixed rules, so mistakes are normal. Compare
          each entry with your CV. Your name, contact details and references are left out.
        </p>
      </div>

      {cvKinds.map((kind) => {
        const part = entries.filter((entry) => entry.kind === kind);
        if (part.length === 0) return null;
        return (
          <section key={kind} aria-labelledby={`found-${kind}`}>
            <h3 id={`found-${kind}`} className="mb-2 text-lg font-semibold">
              {cvParts[kind].heading}
            </h3>
            <ul className="space-y-3">
              {part.map((entry) => (
                <ReviewCard key={entry.id} entry={entry} change={(part) => change(entry.id, part)} />
              ))}
            </ul>
          </section>
        );
      })}

      {leftOver.length > 0 && (
        <section aria-labelledby="left-over" className={cardStyle}>
          <h3 id="left-over" className="font-semibold">
            No place for these lines
          </h3>
          <p className="mt-1 text-sm text-muted">They are not saved. Copy what you need.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 break-words">
            {leftOver.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </section>
      )}

      <div className={`sticky bottom-20 z-10 md:bottom-4 flex flex-wrap items-center gap-4 ${cardStyle}`}>
        <button
          type="button"
          onClick={save}
          disabled={isSaving || chosen.length === 0}
          className={buttonStyle}
        >
          {isSaving ? "Saving..." : `Save ${chosen.length} to my CV`}
        </button>
        <p role="status" className="text-red-700">
          {message}
        </p>
      </div>
    </>
  );
}
