"use client";

import Link from "next/link";
import { type ReactNode, useMemo, useState, useTransition } from "react";
import { saveCv } from "@/app/jobs/[id]/cv/actions";
import { noTranslator, withTranslator } from "@/lib/browser-translator";
import { checkForGermany } from "@/lib/documents/germany-check";
import { type Person, writePeriod } from "@/lib/documents/words";
import {
  applyChanges, checkTexts, countShown, type CvChoices, cvSkills, type DocumentLanguage,
  editableTexts, type Entry, findCuts, findGaps, type Item, itemKey, type JobForCv, makeCv,
  shownSkills, suggestChanges, toContent,
} from "@/lib/tailor";
import { Icon } from "./icons";
import {
  buttonStyle, cardStyle, fieldStyle, hintStyle, linkStyle, quietButtonStyle,
} from "./styles";

const checkboxStyle = "mt-1 size-4 shrink-0 accent-brand";

function Names({ title, names }: { title: string; names: string[] }) {
  return (
    <div>
      <dt className="text-sm font-medium">{title}</dt>
      <dd className="text-sm text-muted">{names.length > 0 ? names.join(", ") : "none"}</dd>
    </div>
  );
}

type Props = {
  jobId: number;
  job: JobForCv;
  items: Item[];
  language: DocumentLanguage;
  start: CvChoices;
  saved: { pages: number; isOld: boolean } | null;
  month: string; // today, such as "2027-01"
  person: Person & { germanLevel: string | null };
};

export function CvTailor({ jobId, job, items, language, start, saved, month, person }: Props) {
  const [choices, setChoices] = useState(start);
  const [savedChoices, setSavedChoices] = useState(saved && !saved.isOld ? start : null);
  const [pages, setPages] = useState(saved?.pages ?? null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  const changes = useMemo(() => suggestChanges(items, job), [items, job]);
  const original = useMemo(() => toContent(items), [items]);
  const offered = applyChanges(items, changes, choices.accepted);
  const content = makeCv(items, changes, choices);
  const problems = checkTexts(choices.texts, items);
  const shown = shownSkills(content, job);
  const mine = cvSkills(items);
  const gaps = findGaps(content, month);
  const hasName = Boolean(person.fullName);
  const isSaved = savedChoices === choices;
  const isBusy = isSaving || progress !== null;
  // The German CV keeps its own wording, so here every text can be changed.
  const isGerman = language === "de";
  const pdfUrl = `/jobs/${jobId}/cv/pdf?language=${language}`;

  const change = (next: Partial<CvChoices>) => {
    setChoices({ ...choices, ...next });
    setMessage(null);
  };
  const toggle = (list: string[], key: string, isOn: boolean) =>
    isOn ? [...list, key] : list.filter((other) => other !== key);
  const hide = (key: string, isHidden: boolean) =>
    change({ hidden: toggle(choices.hidden, key, isHidden) });
  const isHidden = (key: string) => choices.hidden.includes(key);

  // Names of schools, companies and projects are not sent to the translator.
  const names = new Set([
    ...original.projects.map((entry) => entry.title),
    ...[...original.education, ...original.experience, ...original.projects].map(
      (entry) => entry.organisation ?? "",
    ),
  ]);
  const untranslated = isGerman
    ? editableTexts(applyChanges(items, changes, choices.accepted), language).filter(
        (text) => !choices.texts[text]?.trim() && !names.has(text) && !isHidden(text),
      )
    : [];

  async function translate() {
    setMessage(null);
    try {
      const texts = await withTranslator("en", "de", setProgress, async (run) => {
        const result: Record<string, string> = {};
        for (const [index, text] of untranslated.entries()) {
          setProgress(`Translating: ${index + 1} of ${untranslated.length}`);
          result[text] = await run(text);
        }
        return result;
      });
      if (!texts) return setMessage({ text: noTranslator, isError: true });
      change({ texts: { ...choices.texts, ...texts } });
      setMessage({
        text: "Translated by your browser. Read every text and correct it before you send it.",
        isError: false,
      });
    } catch (error) {
      console.warn("The CV could not be translated:", error instanceof Error ? error.name : "");
      setMessage({ text: "The translation did not work. You can write the German text yourself.", isError: true });
    } finally {
      setProgress(null);
    }
  }

  const save = () =>
    startSaving(async () => {
      try {
        const result = await saveCv({ jobId, language, choices });
        if (result.ok) {
          setSavedChoices(choices);
          setPages(result.pages);
          setMessage({ text: "Saved. Your PDF is ready.", isError: false });
        } else setMessage({ text: result.message, isError: true });
      } catch {
        setMessage({ text: "The app did not answer. Is it still running?", isError: true });
      }
    });

  // One text of the CV with your wording for it.
  const textField = (text: string, label: string) => (
    <div className="min-w-0 grow">
      {isGerman && <p className="text-sm break-words text-muted">{text}</p>}
      <textarea
        aria-label={`${label}: ${text}`}
        lang={language}
        value={choices.texts[text] ?? (isGerman ? "" : text)}
        placeholder={isGerman ? "Same as above" : undefined}
        rows={Math.min(6, Math.ceil(text.length / 70))}
        onChange={(event) => change({ texts: { ...choices.texts, [text]: event.target.value } })}
        className={fieldStyle}
      />
      {problems[text]?.map((problem) => (
        <p key={problem} role="alert" className="mt-1 text-sm text-red-700">
          {problem}
        </p>
      ))}
    </div>
  );
  const showBox = (key: string, label: string) => (
    <input
      type="checkbox"
      aria-label={label}
      checked={!isHidden(key)}
      onChange={(event) => hide(key, !event.target.checked)}
      className={checkboxStyle}
    />
  );
  const entryCard = (entry: Entry) => {
    const key = itemKey(entry.itemId);
    return (
      <li key={key} className="border-t border-line pt-3">
        <label className="flex items-start gap-2">
          {showBox(key, `Show ${entry.title}`)}
          <span>
            <span className="font-medium">{entry.title}</span>
            <span className="block text-sm text-muted">
              {[entry.organisation, writePeriod(entry, language)].filter(Boolean).join(", ")}
            </span>
          </span>
        </label>
        {!isHidden(key) && (
          <div className="mt-2 space-y-3 sm:pl-6">
            {isGerman && textField(entry.title, "Title")}
            {isGerman && entry.organisation && textField(entry.organisation, "Place")}
            {entry.details.map((detail) => (
              <div key={detail} className="flex items-start gap-2">
                {showBox(detail, `Show this point: ${detail}`)}
                {isHidden(detail) ? (
                  <p className="text-muted line-through">{detail}</p>
                ) : (
                  textField(detail, "Point")
                )}
              </div>
            ))}
          </div>
        )}
      </li>
    );
  };
  const part = (title: string, children: ReactNode) => (
    <details className="border-t border-line py-3" open={title === "Projects"}>
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <div className="mt-3">{children}</div>
    </details>
  );
  const entries = (title: string, list: Entry[]) =>
    list.length > 0 && part(title, <ul className="space-y-4">{list.map(entryCard)}</ul>);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <aside aria-label="Result" className={`space-y-4 lg:sticky lg:top-4 lg:order-last ${cardStyle}`}>
        {job.skills.length > 0 ? (
          <div>
            <p className="text-lg font-semibold">
              {shown.length} of {job.skills.length} requirements shown
            </p>
            <p className={hintStyle}>
              Before: {countShown(original, job)} of {job.skills.length}, with everything in My CV.
              Only the skills that the app knows are counted.
            </p>
            <dl className="mt-3 space-y-2">
              <Names title="Clear in this CV" names={shown} />
              <Names
                title="You have it, but this CV doesn't show it with the post's word"
                names={job.skills.filter((skill) => mine.has(skill) && !shown.includes(skill))}
              />
              <Names
                title="Not in My CV, so it never goes in"
                names={job.skills.filter((skill) => !mine.has(skill))}
              />
            </dl>
          </div>
        ) : (
          <p>The post names no skill that the app knows, so read it and choose by hand.</p>
        )}

        <div className="text-sm">
          <p className="font-medium">Germany check</p>
          <ul className="mt-1 space-y-2">
            {checkForGermany(content, person).map((point) => (
              <li key={point.name} className="flex items-start gap-2">
                {point.isFine ? (
                  <Icon name="check" className="mt-0.5 size-4 text-emerald-700" />
                ) : (
                  <span aria-hidden="true" className="w-4 shrink-0 text-center font-semibold text-red-700">
                    !
                  </span>
                )}
                <span>
                  {point.name}:{" "}
                  <span className="text-muted">{point.text}</span>{" "}
                  {!point.isFine && (
                    <Link href={point.href} className={linkStyle}>
                      Change it
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {gaps.length > 0 && (
          <div className="text-sm">
            <p className="font-medium">A gap longer than 3 months</p>
            {gaps.map((gap) => (
              <p key={gap.from} className="text-muted">
                {writePeriod({ startMonth: gap.from, endMonth: gap.to }, language)}. Be ready to explain
                it, or add what you did.
              </p>
            ))}
          </div>
        )}

        {isSaved && pages !== null && pages > 1 && (
          <div className="text-sm">
            <p className="font-medium text-red-700">This CV has {pages} pages. One is enough.</p>
            <p className="text-muted">Leave something out, then save again:</p>
            <ul className="mt-2 space-y-2">
              {findCuts(
                // With the original texts, because they are the names of what you hide.
                makeCv(items, changes, { ...choices, texts: {} }),
                job,
              ).map((cut) => (
                <li key={cut.key}>
                  <button type="button" onClick={() => hide(cut.key, true)} className={`text-left ${linkStyle}`}>
                    Leave out: {cut.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {saved?.isOld && !savedChoices && (
          <p className="text-sm">My CV has changed since you saved this one. Save it again.</p>
        )}
        {!hasName && (
          <p className="text-sm">
            <Link href="/cv/contact" className={linkStyle}>
              Add your name and contact details
            </Link>{" "}
            before you save.
          </p>
        )}
        <button
          type="button"
          onClick={save}
          disabled={isBusy || !hasName || Object.keys(problems).length > 0}
          className={`w-full ${buttonStyle}`}
        >
          {isSaving ? "Saving..." : "Save and make the PDF"}
        </button>
        <p role="status" className={`text-sm ${message?.isError ? "text-red-700" : ""}`}>
          {progress ?? message?.text}
        </p>
        {isSaved && !isBusy && (
          <a href={pdfUrl} target="_blank" className={`w-full ${quietButtonStyle}`}>
            <Icon name="out" className="size-4" />
            Open the PDF{pages === 1 && " (1 page)"}
          </a>
        )}
        {Object.keys(problems).length > 0 && (
          <div className="text-sm text-red-700">
            <p className="font-medium">Correct these texts first</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {Object.entries(problems).map(([text, found]) => (
                <li key={text} className="break-words">
                  “{choices.texts[text]}”: {found.join(" ")}
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      <div className="min-w-0 space-y-5">
        <section aria-labelledby="changes" className={cardStyle}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="changes" className="text-xl font-semibold">
              Changes for this job
            </h2>
            {changes.length > 1 && (
              <button
                type="button"
                className={quietButtonStyle}
                onClick={() =>
                  change({
                    accepted:
                      choices.accepted.length === changes.length ? [] : changes.map(({ id }) => id),
                  })
                }
              >
                {choices.accepted.length === changes.length ? "No to all" : "Yes to all"}
              </button>
            )}
          </div>
          <p className={`mt-1 ${hintStyle}`}>
            {changes.length > 0
              ? "Tick what you want. Every change uses only what is in My CV."
              : "Nothing to change: My CV already fits this job as well as it can."}
          </p>
          <ul className="mt-3 space-y-4">
            {changes.map((item) => (
              <li key={item.id} className="border-t border-line pt-4">
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={choices.accepted.includes(item.id)}
                    onChange={(event) =>
                      change({ accepted: toggle(choices.accepted, item.id, event.target.checked) })
                    }
                    className={checkboxStyle}
                  />
                  <span>
                    <span className="font-medium">{item.title}</span>
                    <span className="block text-sm text-muted">{item.reason}</span>
                  </span>
                </label>
                <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-2 sm:pl-6">
                  {(["before", "after"] as const).map((side) => (
                    <div key={side} className="min-w-0 rounded-lg bg-page p-3">
                      <dt className="font-medium">{side === "before" ? "Now" : "With this change"}</dt>
                      <dd className="break-words whitespace-pre-line">{item[side]}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="texts" className={cardStyle}>
          <h2 id="texts" className="text-xl font-semibold">
            {isGerman ? "Your German texts" : "Your texts"}
          </h2>
          <p className={`mt-1 mb-4 ${hintStyle}`}>
            {isGerman
              ? "Write the German text below each line. An empty field keeps the text as it is. Your German texts are used again for the next job."
              : "Say the same facts in other words if it helps. Untick what should not be in this CV."}{" "}
            New numbers, skills and language levels are not accepted.
          </p>
          {isGerman && untranslated.length > 0 && (
            <div className="mb-4">
              <button type="button" disabled={isBusy} onClick={translate} className={quietButtonStyle}>
                <Icon name="language" className="size-4" />
                Translate {untranslated.length} {untranslated.length === 1 ? "text" : "texts"} to German
              </button>
              <p className={`mt-1 ${hintStyle}`}>
                Free, in Chrome or Edge on this computer. Skip it if your CV is already in German.
              </p>
            </div>
          )}
          {offered.summary && part("About me", textField(offered.summary, "About me"))}
          {entries("Projects", offered.projects)}
          {entries("Work experience", offered.experience)}
          {entries("Education", offered.education)}
          {part(
            "Skills and languages",
            <ul className="space-y-4">
              {offered.skills.map((group) => (
                <li key={group.itemId} className="flex items-start gap-2">
                  {showBox(itemKey(group.itemId), `Show ${group.title}`)}
                  <div className="min-w-0 grow">
                    <p>
                      <span className="font-medium">{group.title}:</span> {group.skills.join(", ")}
                    </p>
                    {isGerman && textField(group.title, "Group")}
                  </div>
                </li>
              ))}
              {offered.languages.map((item) => (
                <li key={item.itemId} className="flex items-start gap-2">
                  {showBox(itemKey(item.itemId), `Show ${item.title}`)}
                  <div className="min-w-0 grow">
                    <p>
                      <span className="font-medium">{item.title}:</span> {item.level}
                    </p>
                    {isGerman && textField(item.title, "Language")}
                  </div>
                </li>
              ))}
            </ul>,
          )}
        </section>
      </div>
    </div>
  );
}
