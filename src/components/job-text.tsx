"use client";

import { useState } from "react";
import { noTranslator, withTranslator } from "@/lib/browser-translator";
import type { TextBlock } from "@/lib/parse/blocks";
import { translateBlocks } from "@/lib/translate-blocks";
import { hintStyle, quietButtonStyle } from "./styles";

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

type Props = { blocks: TextBlock[]; language: "de" | "en" | null; emptyText?: string };

export function JobText({
  blocks,
  language,
  emptyText = "This post has no text. Open the original post to read it.",
}: Props) {
  const [english, setEnglish] = useState<TextBlock[] | null>(null);
  const [showEnglish, setShowEnglish] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function translate() {
    setProblem(null);
    try {
      const result = await withTranslator("de", "en", setProgress, (run) =>
        translateBlocks(blocks, run, (percent) => setProgress(`Translating: ${percent}%`)),
      );
      if (!result) return setProblem(noTranslator);
      setEnglish(result);
      setShowEnglish(true);
    } catch (error) {
      console.warn("The post could not be translated:", error);
      setProblem(
        "The translation did not work. You can right-click the page in Chrome and choose Translate to English.",
      );
    } finally {
      setProgress(null);
    }
  }

  if (blocks.length === 0) return <p>{emptyText}</p>;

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
