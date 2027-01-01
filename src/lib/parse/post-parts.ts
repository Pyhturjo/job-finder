import { htmlToBlocks, type TextBlock } from "./blocks";

const taskHeading =
  /aufgabe|stellenbeschreibung|tätigkeit(?:en|sfeld)|herausforderungen|was du (?:machst|tust|bewegst|bei uns)|(?:dich|dir|sie|euch)(?: bei uns)? erwartet|erwarte[tn] (?:dich|dir|sie|euch)|dein(?:e|en)? (?:rolle|mission|job|beitrag|impact)|tragen sie|einblick in die position|darum geht|tasks|responsibilit|what you(?:['’]ll| will)? (?:do|be doing|work on)|your (?:role|mission|impact|job)|in this role/i;
const needHeading =
  /profil(?!e of)|anforderung|qualifi[kc]ation|mitbring|bringst du|bringen sie|background|voraussetzung|stärken|das (?:hast|kannst) du|zeichnet (?:dich|sie) aus|dich ausmacht|überzeugst du|(?:passt du|passen sie)|suchen (?:wir )?(?:dich|sie)|uns wünschen|wünschen wir|erwarten wir|requirements|what you (?:bring|need|have)|you (?:bring|have)|your (?:skills|background)|about you|who you are|looking for|what we expect|must[- ]haves?/i;
// The part after the requirements: what the company offers and how to apply.
const otherHeading =
  /bieten|benefit|vorteil|warum|über uns|für uns|kontakt|bewerb|bewirb|interess|freuen|gehalt|what we offer|we offer|perks|why |about us|apply|contact|additional information/i;
const advert = /find (?:more )?(?:english speaking )?jobs in germany/i;

const MAX_ITEMS = 8;
type Part = "tasks" | "needs" | null;

function partOf(heading: string): Part | "other" {
  if (needHeading.test(heading)) return "needs";
  if (taskHeading.test(heading)) return "tasks";
  return otherHeading.test(heading) ? "other" : null;
}

// Many posts only make a heading bold, so a short line can be one too.
function isHeading(block: TextBlock, next: TextBlock | undefined): boolean {
  if (block.type === "list") return false;
  if (block.type === "heading") return true;
  if (block.text.length < 80 && next?.type === "list") return true;
  return block.text.length < 50 && !/[.!]$/.test(block.text) && partOf(block.text) !== null;
}

// Finds the tasks and the requirements of a post by its headings. An empty list
// means that the post has no such heading.
export function readPostParts(html: string): { tasks: string[]; needs: string[] } {
  const blocks = htmlToBlocks(html);
  const found = { tasks: [] as string[], needs: [] as string[] };
  // Lists say it shorter than paragraphs, so paragraphs only count without them.
  const inLists = { tasks: [] as string[], needs: [] as string[] };
  let current: Part = null;
  for (const [index, block] of blocks.entries()) {
    if (block.type !== "list" && isHeading(block, blocks[index + 1])) {
      const part = partOf(block.text);
      // A line such as "In the team:" belongs to the part around it, but a real
      // heading starts something new.
      if (part !== null) current = part === "other" ? null : part;
      else if (block.type === "heading") current = null;
      continue;
    }
    if (!current) continue;
    const texts = (block.type === "list" ? block.items : [block.text]).filter(
      (text) => /\p{L}/u.test(text) && !advert.test(text),
    );
    found[current].push(...texts);
    if (block.type === "list") inLists[current].push(...texts);
  }
  const best = (part: "tasks" | "needs") =>
    (inLists[part].length > 0 ? inLists[part] : found[part]).slice(0, MAX_ITEMS);
  return { tasks: best("tasks"), needs: best("needs") };
}
