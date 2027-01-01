import { decodeCharacters } from "./html";

export type TextBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

// Splits a job post into headings, paragraphs and lists. The result holds plain
// text only, so scripts, styles and links from the post can never run.
export function htmlToBlocks(html: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  const clean = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe)\b[\s\S]*?<\/\1\s*>/gi, "");
  let kind: "heading" | "paragraph" | "item" = "paragraph";
  let text = "";
  let isAfterBullet = false;

  function finish() {
    const line = decodeCharacters(text).replace(/\s+/g, " ").trim();
    text = "";
    if (!line) return;
    // Some posts type their own "•" or "- " and don't use a real list.
    const typedItem = line.match(/^(?:[•·▪‣]\s*|[-–*]\s+)(.+)$/u);
    // A "-" alone on its line belongs to the next line.
    if (kind !== "item" && /^[-–•·*]$/u.test(line)) {
      isAfterBullet = true;
      return;
    }
    const isItem = kind === "item" || typedItem || isAfterBullet;
    isAfterBullet = false;
    if (isItem) {
      const item = typedItem ? typedItem[1] : line;
      const last = blocks.at(-1);
      if (last?.type === "list") last.items.push(item);
      else blocks.push({ type: "list", items: [item] });
    } else {
      blocks.push({ type: kind === "heading" ? "heading" : "paragraph", text: line });
    }
  }

  for (const part of clean.split(/(<\/?[a-z][^>]*>)/i)) {
    const tag = part.match(/^<(\/?)([a-z][a-z0-9]*)/i);
    if (!tag) {
      text += part;
      continue;
    }
    const [, slash, tagName] = tag;
    const name = tagName.toLowerCase();
    const isEnd = slash === "/";
    if (/^h[1-6]$/.test(name)) {
      finish();
      kind = isEnd ? "paragraph" : "heading";
    } else if (name === "li") {
      finish();
      kind = isEnd ? "paragraph" : "item";
    } else if (/^(?:ul|ol|div|section|table|tr|hr|p|br)$/.test(name)) {
      // "<li><p>text</p></li>" is common, so a paragraph does not end the item.
      finish();
    }
  }
  finish();
  return blocks;
}

// The parts of a post: each heading with the texts below it. A short line right
// before a list is a heading too, because many posts only make it bold.
export function toSections(blocks: TextBlock[]): { heading: string; texts: string[] }[] {
  const sections: { heading: string; texts: string[] }[] = [{ heading: "", texts: [] }];
  for (const [index, block] of blocks.entries()) {
    const isHeading =
      block.type === "heading" ||
      (block.type === "paragraph" && block.text.length < 80 && blocks[index + 1]?.type === "list");
    if (isHeading) sections.push({ heading: block.text, texts: [] });
    else sections[sections.length - 1].texts.push(...(block.type === "list" ? block.items : [block.text]));
  }
  return sections;
}
