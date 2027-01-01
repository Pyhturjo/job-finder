import { htmlToBlocks, toSections } from "./blocks";

const taskHeading =
  /aufgaben|tätigkeiten|was du (?:machst|tust|bewegst)|das erwartet dich|was dich erwartet|deine (?:rolle|mission)|darum geht|tasks|responsibilit|what you(?:['’]ll| will)? (?:do|be doing|work on)|your (?:role|mission|impact|job)|in this role|how you(?:['’]ll| will)/i;
const needHeading =
  /profil(?!e of)|anforderungen|qualifikation|mitbring|bringst du mit|voraussetzung|das (?:hast|kannst) du|zeichnet dich aus|dich aus|erwarten wir|requirements|what you (?:bring|need|have)|you (?:bring|have)|your (?:skills|background)|qualifications|about you|who you are|looking for|what we expect|must[- ]haves?/i;

const MAX_ITEMS = 8;

// Finds the tasks and the requirements of a post by its headings. An empty list
// means that the post has no such heading.
export function readPostParts(html: string): { tasks: string[]; needs: string[] } {
  const parts = { tasks: [] as string[], needs: [] as string[] };
  for (const { heading, texts } of toSections(htmlToBlocks(html))) {
    if (needHeading.test(heading)) parts.needs.push(...texts);
    else if (taskHeading.test(heading)) parts.tasks.push(...texts);
  }
  return { tasks: parts.tasks.slice(0, MAX_ITEMS), needs: parts.needs.slice(0, MAX_ITEMS) };
}
