import { expect, it } from "vitest";
import type { TextBlock } from "@/lib/parse/blocks";
import { translateBlocks } from "@/lib/translate-blocks";

it("translates every piece and keeps the order of headings and lists", async () => {
  const blocks: TextBlock[] = [
    { type: "heading", text: "Aufgaben" },
    { type: "list", items: ["Testen", "Programmieren"] },
    { type: "paragraph", text: "Wir freuen uns" },
  ];
  const progress: number[] = [];
  const result = await translateBlocks(blocks, async (text) => `EN ${text}`, (percent) =>
    progress.push(percent),
  );

  expect(result).toEqual([
    { type: "heading", text: "EN Aufgaben" },
    { type: "list", items: ["EN Testen", "EN Programmieren"] },
    { type: "paragraph", text: "EN Wir freuen uns" },
  ]);
  expect(progress).toEqual([25, 50, 75, 100]);
});
