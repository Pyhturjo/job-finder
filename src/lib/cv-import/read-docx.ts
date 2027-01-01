import { inflateRawSync } from "node:zlib";
import { XMLParser } from "fast-xml-parser";
import { type CvLine, toLine } from "./line";

const MAX_XML = 20 * 1024 * 1024;

// A .docx file is a zip file with XML files inside. This takes one of them out.
function unzip(zip: Buffer, name: string): Buffer | null {
  // The list of all files stands at the end, after this sign.
  const listEnd = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (listEnd < 0) return null;
  let at = zip.readUInt32LE(listEnd + 16);
  for (let left = zip.readUInt16LE(listEnd + 10); left > 0; left -= 1) {
    if (zip.readUInt32LE(at) !== 0x02014b50) return null;
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const start = zip.readUInt32LE(at + 42);
    if (zip.toString("utf8", at + 46, at + 46 + nameLength) === name) {
      const from = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28);
      const data = zip.subarray(from, from + size);
      // The limit stops a small file from filling the whole memory.
      return method === 0 ? data : inflateRawSync(data, { maxOutputLength: MAX_XML });
    }
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  return null;
}

// With "preserveOrder", every XML tag is an object such as { "w:p": [...] }.
type Node = Record<string, unknown>;
const tagOf = (node: Node) => Object.keys(node).find((key) => key !== ":@") ?? "";
const childrenOf = (node: Node) => {
  const value = node[tagOf(node)];
  return Array.isArray(value) ? (value as Node[]) : [];
};

function textOf(nodes: Node[]): string {
  return nodes
    .map((node) => {
      const tag = tagOf(node);
      if (tag === "#text") return String(node["#text"]);
      if (tag === "w:tab") return "\t";
      if (tag === "w:br" || tag === "w:cr") return "\n";
      // "Fallback" repeats a text box. "pPr" only describes the paragraph.
      if (tag === "mc:Fallback" || tag === "w:pPr" || tag === "w:del" || tag === "w:instrText") return "";
      if (tag === "w:p") return `\n${textOf(childrenOf(node))}\n`;
      return textOf(childrenOf(node));
    })
    .join("");
}

// A heading can be in a list too, but it is not a point of text.
function isListItem(paragraph: Node): boolean {
  const properties = childrenOf(paragraph).find((node) => tagOf(node) === "w:pPr");
  const text = JSON.stringify(properties ?? {});
  const isPoint = text.includes('"w:numPr"') || /"@_w:val":"(?:List(?:Bullet|Number)|Aufzhlungszeichen)/i.test(text);
  return isPoint && !/"@_w:val":"(?:Heading|Title|berschrift)/i.test(text);
}

export function readDocx(file: Uint8Array): CvLine[] {
  const xml = unzip(Buffer.from(file), "word/document.xml");
  if (!xml) throw new Error("This is not a Word file.");
  const parser = new XMLParser({
    preserveOrder: true, ignoreAttributes: false, trimValues: false, parseTagValue: false, processEntities: true,
  });

  const lines: CvLine[] = [];
  let gap = false;
  const add = (text: string, isItem: boolean) => {
    for (const part of text.replace(/^\n+|\n+$/g, "").split("\n")) {
      const line = toLine(part, { gapBefore: gap, isListItem: isItem });
      gap = line === null;
      if (line) lines.push(line);
    }
  };
  const walk = (nodes: Node[]) => {
    for (const node of nodes) {
      const tag = tagOf(node);
      if (tag === "w:p") {
        add(textOf(childrenOf(node)), isListItem(node));
      } else if (tag === "w:tr") {
        const cells = childrenOf(node).filter((cell) => tagOf(cell) === "w:tc");
        const texts = cells.map((cell) => textOf(childrenOf(cell)).trim());
        // A row of short cells is one line. Long cells are columns of the page.
        if (texts.every((text) => !text.includes("\n"))) add(texts.join("\t"), false);
        else cells.forEach((cell) => walk(childrenOf(cell)));
      } else if (tag !== "#text" && tag !== "w:sectPr") {
        walk(childrenOf(node));
      }
    }
  };
  walk(parser.parse(xml.toString("utf8")) as Node[]);
  return lines;
}
