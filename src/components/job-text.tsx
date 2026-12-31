"use client";

import { useState } from "react";
import type { TextBlock } from "@/lib/parse/blocks";
import { translateBlocks } from "@/lib/translate-blocks";
import { hintStyle, quietButtonStyle } from "./styles";

// Chrome and Edge can translate on the computer itself, for free. TypeScript
// does not know this feature yet, so we describe the part we use.
type BrowserTranslator = {
  translate: (text: string) => Promise<string>;
  destroy: () => void;
};
type TranslatorFeature = {
  create: (options: {
    sourceLanguage: string;
    targetLanguage: string;
    signal: AbortSignal;
    monitor: (monitor: EventTarget) => void;
  }) => Promise<BrowserTranslator>;
};

const MAX_WAIT_MS = 5 * 60_000;

function Blocks({ blocks }: { blocks: TextBlock[] }) {
  return blocks.map((block, index) => {
    if (block.type === "heading") {
      return (
        <h3 key={index} className="pt-3 text-lg font-semibold">
          {block.text}
        </h3>
      );
    }
    if (block.type === "paragraph") return <p key={index}>{block.text}</p>;
    return (
      <ul key={index} className="list-disc space-y-1 pl-5">
        {block.items.map((item, itemIndex) => (
          <li key={itemIndex}>{item}</li>
        ))}
      </ul>
    );
  });
}

type Props = { blocks: TextBlock[]; language: "de" | "en" | null };

export function JobText({ blocks, language }: Props) {
  const [english, setEnglish] = useState<TextBlock[] | null>(null);
  const [showEnglish, setShowEnglish] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function translate() {
    setProblem(null);
    const feature = (globalThis as { Translator?: TranslatorFeature }).Translator;
    if (!feature) {
      setProblem(
        "This browser can't translate here. Use Chrome or Edge on a computer.",
      );
      return;
    }

    setProgress("Preparing the translation. The first time can take a few minutes.");
    let translator: BrowserTranslator | null = null;
    try {
      translator = await feature.create({
        sourceLanguage: "de",
        targetLanguage: "en",
        signal: AbortSignal.timeout(MAX_WAIT_MS),
        monitor: (monitor) =>
          monitor.addEventListener("downloadprogress", (event) => {
            const percent = Math.round((event as ProgressEvent).loaded * 100);
            setProgress(`Downloading the language files: ${percent}%`);
          }),
      });
      const { translate: run } = translator;
      const result = await translateBlocks(blocks, run.bind(translator), (percent) =>
        setProgress(`Translating: ${percent}%`),
      );
      setEnglish(result);
      setShowEnglish(true);
    } catch (error) {
      console.warn("The post could not be translated:", error);
      setProblem(
        "The translation did not work. You can right-click the page in Chrome and choose Translate to English.",
      );
    } finally {
      translator?.destroy();
      setProgress(null);
    }
  }

  if (blocks.length === 0) return <p>This post has no text. Open the original post to read it.</p>;

  const isEnglishShown = showEnglish && english !== null;
  return (
    <div className="max-w-2xl">
      {language !== "en" && (
        <div className="mb-4">
          <button
            type="button"
            disabled={progress !== null}
            onClick={() => (english ? setShowEnglish(!showEnglish) : translate())}
            className={quietButtonStyle}
          >
            {isEnglishShown ? "Show the original text" : "Show in English"}
          </button>
          <p role="status" className={`mt-2 ${hintStyle}`}>
            {progress ??
              (isEnglishShown &&
                "Translated by your browser. Check important details in the original text.")}
          </p>
          {problem && (
            <p role="alert" className="text-sm text-red-700">
              {problem}
            </p>
          )}
        </div>
      )}
      <div
        lang={isEnglishShown ? "en" : (language ?? undefined)}
        className="space-y-3 break-words"
      >
        <Blocks blocks={isEnglishShown ? english : blocks} />
      </div>
    </div>
  );
}
