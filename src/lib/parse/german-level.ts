import type { germanLevels, germanSources } from "@/db/schema";
import type { PostLanguage } from "./language";
import { wholeWord } from "./words";

export type GermanLevel = (typeof germanLevels)[number];
export type GermanResult = {
  level: GermanLevel | null; // "none" = not required, null = unknown
  source: (typeof germanSources)[number];
};

type Finding = { level: GermanLevel; exact: boolean };

// "Deutschland", "deutsche Hochschule", "German market" and similar are not
// about language skills.
const german = wholeWord(
  "(?<!swiss[\\s-]|ch-|learn(?:ing)?\\s)(?:deutsch(?:-?(?:sprach)?kenntnissen?|sprachig\\p{L}*)?|deutsche[nr]?\\s+sprach\\p{L}*|german(?:[\\s-]speak\\p{L}*)?)(?!\\s+(?:lesson|class|course|language\\s+(?:class|course|lesson|learning|budget|training)|market|compan|customer|client|team|office|law|tax|universit|school|degree|student|start|econom|engineer))",
);
const otherLanguage =
  /englisch|english|französisch|french|spanisch|spanish|niederländisch|dutch|italienisch|italian/i;
const exactLevel = /(?<![\p{L}\p{N}])[ABC][12](?![\p{L}\p{N}])/gu;

// The order matters: "gute Grundkenntnisse" is basic, "sehr gute" is not "gute".
const wordLevels: [RegExp, GermanLevel][] = [
  [/grundkenntnisse|grundlegend|basic|basis/i, "A2"],
  [/(?:nahezu|fast)\s+muttersprach|near[\s-]native/i, "C1"],
  [/muttersprach|native|mother\s+tongue/i, "C2"],
  [
    /fließend|fliessend|verhandlungssicher|fluen(?:t|cy)|sehr\s+gut|very\s+good|excellent|ausgezeichnet|hervorragend|stilsicher|geschäftsfähig/i,
    "C1",
  ],
  [wholeWord("gut(?:e[nrsm]?)?|good"), "B2"],
];

const notRequired =
  /(?:a|big|strong|huge)\s+plus|is\s+plus|(?:a|considered)\s+bonus|bonus\s+points?|nice[\s-]to[\s-]have|(?:von|ein|starker|großer|klarer)\s+vorteil|wünschenswert|advantage|beneficial|not\s+(?:required|necessary|needed|mandatory)|nicht\s+(?:zwingend\s+|unbedingt\s+)?(?:erforderlich|notwendig|nötig|vorausgesetzt)|(?<!\p{L})(?:no|kein[e]?)\s+(?:german|deutsch)/iu;

// "German and Dutch skills are a plus": the end counts for the whole list.
const listNotRequired =
  /^[^,;]*(?<!\p{L})(?:sind|are)\s+(?:\p{L}+\s+){0,2}(?:von\s+vorteil|wünschenswert|plus|beneficial)[^\p{L}]*$/iu;

// "Written and spoken" is one thing, so the "and" must not split the sentence.
const writtenAndSpoken =
  /(?<!\p{L})(written|spoken|verbal|oral|wort|schriftlich\p{L}*|mündlich\p{L}*)\s*(?:and|und|&)\s*(?=(?:written|spoken|verbal|oral|schrift|mündlich))/giu;

const skillWords = "(?:(?:sehr|gute[nrs]?|very|good|fluent|fließend(?:e[nrs]?)?)\\s+)*";
const either = new RegExp(
  `(?:deutsch|german)(?:kenntnisse|-)?\\s*(?:oder|and/or|und/oder|or)\\s+${skillWords}(?:englisch|english)|(?:englisch|english)(?:kenntnisse|-)?\\s*(?:oder|and/or|und/oder|or)\\s+${skillWords}(?:deutsch|german)`,
  "iu",
);

// "Good" can describe anything, as in "good team player with German skills".
// It only counts when nothing but these words stands between it and the language.
const vagueWords = /sehr\s+gut|very\s+good|excellent|ausgezeichnet|hervorragend|(?<!\p{L})(?:gut|good)/iu;
const linkWords =
  /^(?:e[nrsm]?|n|written|spoken|working|knowledge|command|skills?|level|language|proficiency|communication|kenntnisse|sprachkenntnisse|sprichst|sprechen|bis|flie(?:ß|ss)ende?|of|in|the|der|is|are|sind|ist|und|and|[^\p{L}])*$/iu;

function isAboutLanguage(clause: string, levelAt: number): boolean {
  const level = clause.slice(levelAt).match(vagueWords);
  if (!level || level.index !== 0) return true;

  const languages = [clause.match(german), clause.match(otherLanguage)];
  return languages.some((language) => {
    if (language?.index === undefined) return false;
    const levelEnd = levelAt + level[0].length;
    const languageEnd = language.index + language[0].length;
    const between =
      language.index >= levelEnd
        ? clause.slice(levelEnd, language.index)
        : clause.slice(languageEnd, levelAt);
    return linkWords.test(between);
  });
}

const nativeOrFluent =
  /(?:muttersprach|native).*(?<!\p{L})(?:oder|or)(?!\p{L}).*(?:fließend|verhandlungssicher|geschäftsfähig|fluen)/iu;

const lowestFirst = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

function levelIn(clause: string): (Finding & { index: number }) | null {
  const exact = [...clause.matchAll(exactLevel)];
  if (exact.length > 0) {
    // "B2-C1" or "C1/C2": the lower one is enough.
    const level = lowestFirst.find((name) => exact.some((m) => m[0] === name))!;
    return { level, exact: true, index: exact[0].index };
  }
  for (const [words, level] of wordLevels) {
    const index = clause.search(words);
    if (index < 0) continue;
    // "Native or fluent": the lower one is enough.
    if (level === "C2" && nativeOrFluent.test(clause)) return { level: "C1", exact: false, index };
    return isAboutLanguage(clause, index) ? { level, exact: false, index } : null;
  }
  return null;
}

// True for a clause like "German" or "German is a must", which has no level.
function isBare(clause: string): boolean {
  const rest = clause
    .replace(german, "")
    .replace(/(?<!\p{L})(?:language|skills?|sprache|in|both|sowohl|is|are|a|must|required|mandatory|written|spoken|wort|schrift|ist|sind|erforderlich|ein|muss)(?!\p{L})|[^\p{L}]/giu, "");
  return rest.length === 0;
}

// "German and English (B2 each)" gives the level once for both.
const levelForEach =
  /(?<!\p{L})(?:jeweils|each)\s+(?:\p{L}+\.?\s+){0,3}([ABC][12])(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])([ABC][12])\s+(?:jeweils|each)(?!\p{L})/iu;

function readSentence(original: string): Finding[] {
  const sentence = original
    .replace(writtenAndSpoken, "$1/")
    .replace(/(?<!\p{L})deutschen?\s+und\s+englischen?\s+sprachkenntnisse/giu, "Deutsch- und Englischkenntnisse")
    .replace(/(?<!\p{L})englischen?\s+und\s+deutschen?\s+sprachkenntnisse/giu, "Englisch- und Deutschkenntnisse");
  if (either.test(sentence)) return [{ level: "none", exact: true }];

  const each = levelForEach.exec(sentence);
  if (each && german.test(sentence) && !notRequired.test(sentence)) {
    return [{ level: (each[1] ?? each[2]).toUpperCase() as GermanLevel, exact: true }];
  }

  // Split "fluent English and basic German" so each language keeps its own level.
  const parts = sentence.split(/(,|;|(?<!\p{L})(?:und|and|sowie|as well as|but|aber)(?!\p{L})|&)/iu);
  const findings: Finding[] = [];

  for (let i = 0; i < parts.length; i += 2) {
    const clause = parts[i];
    if (!german.test(clause)) continue;

    if (notRequired.test(clause)) {
      findings.push({ level: "none", exact: true });
      continue;
    }
    const own = levelIn(clause);
    if (own) {
      findings.push(own);
      continue;
    }
    if (!isBare(clause)) continue;

    // "Fluent in English and German": the level before also counts for German.
    const previous = parts[i - 2];
    const shared = previous ? levelIn(previous) : null;
    if (shared && shared.index < previous.search(otherLanguage)) {
      findings.push(shared);
      continue;
    }

    // "German and English at C1 level": the level after also counts for German.
    const next = parts[i + 2];
    const joined = parts[i + 1] !== "," && parts[i + 1] !== ";";
    if (!next || !joined) continue;
    if (notRequired.test(next)) {
      findings.push({ level: "none", exact: true });
      continue;
    }
    const following = levelIn(next);
    const languageAt = next.search(otherLanguage);
    if (following && languageAt >= 0 && following.index > languageAt) {
      findings.push(following);
    } else if (listNotRequired.test(parts.slice(i).join(""))) {
      findings.push({ level: "none", exact: true });
    }
  }
  return findings;
}

function splitSentences(text: string): string[] {
  return text
    // "Deutsch (Schweizerdeutsch von Vorteil)" is about another language.
    .replace(/\([^)\n]*(?:schweizerdeutsch|swiss)[^)\n]*\)/giu, "")
    // Some posts break lines in the middle: "sehr gute", then "Deutschkenntnisse".
    .replace(/(?<=(?<!\p{L})(?:sehr|gute[nrs]?|flie(?:ß|ss)ende[nrs]?|verhandlungssichere[nrs]?|very|good|fluent))\s*\n\s*(?=\p{L})/giu, " ")
    .replace(/(?<!\p{L})(mind|min|max|ca|bzw|inkl|e\.g|i\.e|z\.\s?b)\./giu, "$1")
    .split(/\n|[.!?•](?=\s|$)/u);
}

// "You communicate in German and English": German is needed, without a level.
const usesGerman =
  /(?<!\p{L})(?:speak|(?:communicat\p{L}*|work|proficien\p{L}*|skills)\s+in)\s+(?:both\s+)?(?:english\s+(?:and|&)\s+)?german(?=\s*(?:$|[,;)]|(?:and|&)\s+english))/iu;

// The sentence of the post that names the German level, in its own words.
export function findGermanSentence(text: string, level: GermanLevel | null): string | null {
  const sentences = text.split(/\n|(?<=[.!?•])\s/u).map((sentence) => sentence.replace(/^[\s•·▪‣*–-]+/u, "").trim());
  return (
    sentences.find((sentence) => readSentence(sentence).some((found) => found.level === level)) ??
    sentences.find((sentence) => usesGerman.test(sentence)) ??
    null
  );
}

export function readGermanLevel(
  text: string,
  language: PostLanguage | null,
): GermanResult {
  const all = splitSentences(text).flatMap(readSentence);
  // "C1" is clearer than "good", so exact levels win.
  const exact = all.filter((finding) => finding.exact);
  const levels = new Set((exact.length > 0 ? exact : all).map((f) => f.level));

  if (levels.size === 1) return { level: [...levels][0], source: "stated" };
  // The post contradicts itself, so we don't know.
  if (levels.size > 1) return { level: null, source: "unknown" };
  const isUsed = splitSentences(text).some(
    (sentence) => usesGerman.test(sentence) && !notRequired.test(sentence),
  );
  if (language === "de" || isUsed) return { level: "B2", source: "guessed" };
  return { level: null, source: "unknown" };
}
