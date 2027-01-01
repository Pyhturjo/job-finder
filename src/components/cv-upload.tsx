"use client";

import { type FormEvent, useActionState, useState } from "react";
import { type UploadState, uploadCv } from "@/app/cv/import/actions";
import { MAX_FILE_MB } from "@/lib/cv-import/limits";
import { CvReview } from "./cv-review";
import { buttonStyle, cardStyle, fieldStyle, hintStyle, labelStyle } from "./styles";

export function CvUpload() {
  const [state, action, isReading] = useActionState<UploadState, FormData>(uploadCv, null);
  const [tooBig, setTooBig] = useState(false);
  const found = state && "drafts" in state ? state : null;
  const error = tooBig
    ? `This file is too big. The limit is ${MAX_FILE_MB} MB.`
    : state && "error" in state && state.error;

  const checkSize = (event: FormEvent<HTMLInputElement>) => {
    const size = event.currentTarget.files?.[0]?.size ?? 0;
    setTooBig(size > MAX_FILE_MB * 1024 * 1024);
  };

  return (
    <div className="max-w-3xl space-y-5">
      <form action={action} className={`space-y-4 ${cardStyle}`}>
        <div>
          <label htmlFor="file" className={labelStyle}>
            {found ? "Choose another file" : "Your CV"}
          </label>
          <input
            id="file"
            name="file"
            type="file"
            required
            accept=".pdf,.docx,.doc,.txt"
            onChange={checkSize}
            aria-describedby="file-hint"
            className={`${fieldStyle} file:mr-3 file:rounded-md file:border-0 file:bg-brand-soft file:px-3 file:py-1 file:text-sm file:font-medium file:text-brand-dark`}
          />
          <p id="file-hint" className={`mt-1 ${hintStyle}`}>
            PDF or Word, up to {MAX_FILE_MB} MB. The file is read on this computer. It is not sent
            to anyone, and the file itself is not saved.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={isReading || tooBig} className={buttonStyle}>
            {isReading ? "Reading..." : "Read my CV"}
          </button>
          <p role="status" className="text-red-700">
            {!isReading && error}
          </p>
        </div>
      </form>

      {found && !isReading && <CvReview key={found.id} {...found} />}
    </div>
  );
}
