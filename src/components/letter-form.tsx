"use client";

import { useState, useTransition } from "react";
import { keepLetter } from "@/app/jobs/[id]/letter/actions";
import { checkLetter, countWords, MAX_WORDS } from "@/lib/documents/letter";
import type { DocumentLanguage } from "@/lib/tailor";
import { buttonStyle, cardStyle, fieldStyle, hintStyle, labelStyle, quietButtonStyle } from "./styles";

type Props = {
  jobId: number;
  language: DocumentLanguage;
  draft: string;
  saved: string | null;
  known: Parameters<typeof checkLetter>[1];
};

export function LetterForm({ jobId, language, draft, saved, known }: Props) {
  const [body, setBody] = useState(saved ?? draft);
  const [message, setMessage] = useState("");
  const [isSaving, startSaving] = useTransition();
  const problems = checkLetter(body, known);

  const change = (text: string) => {
    setBody(text);
    setMessage("");
  };
  const save = () =>
    startSaving(async () => {
      const isSaved = await keepLetter({ jobId, language, body }).catch(() => false);
      setMessage(isSaved ? "Saved." : "The letter could not be saved. Try again.");
    });
  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setMessage("Copied. You can paste it into an email or a form.");
    } catch {
      setMessage("Copying did not work. Select the text and press Ctrl + C.");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className={cardStyle}>
        <label className={labelStyle}>
          The letter
          <textarea
            value={body}
            lang={language}
            rows={24}
            onChange={(event) => change(event.target.value)}
            className={`${fieldStyle} leading-relaxed font-normal`}
          />
        </label>
      </div>
      <aside aria-label="Check" className={`space-y-4 ${cardStyle}`}>
        <p className="text-lg font-semibold">
          {countWords(body)} of {MAX_WORDS} words
        </p>
        {problems.length > 0 ? (
          <div>
            <p className="font-medium">Before you send it</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-red-700">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm">No gaps left. Read it once more aloud before you send it.</p>
        )}
        <p className={hintStyle}>
          The draft uses only facts from My CV and the post. Change it until it sounds like you.
        </p>
        <button type="button" onClick={save} disabled={isSaving || !body.trim()} className={`w-full ${buttonStyle}`}>
          {isSaving ? "Saving..." : "Save the letter"}
        </button>
        <button type="button" onClick={copy} className={`w-full ${quietButtonStyle}`}>
          Copy the text
        </button>
        {body !== draft && (
          <button
            type="button"
            className={`w-full ${quietButtonStyle}`}
            onClick={() => {
              if (window.confirm("Replace your text with a new draft?")) change(draft);
            }}
          >
            Start again with a new draft
          </button>
        )}
        <p role="status" className="text-sm">
          {message}
        </p>
      </aside>
    </div>
  );
}
