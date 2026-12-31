import type { TextBlock } from "@/lib/parse/blocks";

// Translates a post piece by piece, so headings and lists stay where they are.
export async function translateBlocks(
  blocks: TextBlock[],
  translate: (text: string) => Promise<string>,
  onProgress: (percent: number) => void,
): Promise<TextBlock[]> {
  const total = blocks.reduce((sum, block) => sum + (block.type === "list" ? block.items.length : 1), 0);
  let done = 0;
  async function next(text: string) {
    const translated = await translate(text);
    done += 1;
    onProgress(Math.round((done / total) * 100));
    return translated;
  }

  const result: TextBlock[] = [];
  for (const block of blocks) {
    if (block.type === "list") {
      const items: string[] = [];
      for (const item of block.items) items.push(await next(item));
      result.push({ type: "list", items });
    } else {
      result.push({ type: block.type, text: await next(block.text) });
    }
  }
  return result;
}
