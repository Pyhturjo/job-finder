import { htmlToBlocks } from "./blocks";
import { readSkills } from "./skills";
import { wholeWord } from "./words";

// "React is a plus", "von Vorteil": the whole sentence is about extras.
const niceSentence = wholeWord(
  "nice[\\s-]to[\\s-]haves?|(?:a|big|strong|huge|real)\\s+plus|plus(?:punkte?|\\s+points?)|bonus(?:\\s+points?|punkte?)?|von\\s+vorteil|(?:ein|klarer|großer)\\s+vorteil|wünschenswert|desirable|desired|preferred|advantage(?:ous)?|beneficial|gern(?:e)?\\s+gesehen|kein\\s+muss|not\\s+(?:required|a\\s+must)|nicht\\s+zwingend\\p{L}*|optional",
);
// "Python, ideally Django": only the words after it are extras.
const niceFromHere = wholeWord("ideally|idealerweise|preferably|vorzugsweise|im\\s+idealfall|bestenfalls");

// Splits a text into what is a must and what is a plus.
function split(text: string, isNiceSection: boolean): { must: string; nice: string } {
  const result = { must: "", nice: "" };
  // A dot inside "Node.js" has no space after it, so it does not split.
  for (const sentence of text.split(/[.;!](?=\s|$)/)) {
    if (isNiceSection || niceSentence.test(sentence)) {
      result.nice += `${sentence}\n`;
      continue;
    }
    const start = sentence.match(niceFromHere)?.index ?? sentence.length;
    result.must += `${sentence.slice(0, start)}\n`;
    result.nice += `${sentence.slice(start)}\n`;
  }
  return result;
}

// Which of the skills in a post are only a plus. A skill that is also named as
// a must somewhere stays a must.
export function readNiceSkills(title: string, html: string, skills: string[]): string[] {
  if (skills.length === 0) return [];
  let must = `${title}\n`;
  let nice = "";
  let isNiceSection = false;

  const blocks = htmlToBlocks(html);
  for (const [index, block] of blocks.entries()) {
    const isHeading =
      block.type === "heading" ||
      (block.type === "paragraph" && block.text.length < 80 && blocks[index + 1]?.type === "list");
    if (isHeading) isNiceSection = niceSentence.test(block.text) || niceFromHere.test(block.text);

    for (const text of block.type === "list" ? block.items : [block.text]) {
      const parts = split(text, isNiceSection);
      must += parts.must;
      nice += parts.nice;
    }
  }
  const mustSkills = new Set(readSkills(must));
  return readSkills(nice).filter((skill) => skills.includes(skill) && !mustSkills.has(skill));
}
