import type { CvKind } from "@/lib/cv";

// Where a line belongs. "course" becomes education, "private" is left out on
// purpose, and "other" has no place on the CV page.
export type Section = CvKind | "course" | "private" | "other";

const headings: [Section, RegExp][] = [
  ["summary", /^(?:(?:career|professional|personal|executive) )?(?:summary|objectives?|profile|statement|overview)$|^about(?: me)?$|^(?:kurz)?profil$|^über mich$|^zusammenfassung$/],
  ["education", /^(?:academic |formal )?(?:education(?:al)?|academics?)(?: (?:background|qualifications?|history|details|records?))?$|^qualifications?$|^(?:aus)?bildung(?:sweg|sgang)?$|^studium$|^(?:akademische|schulische) (?:aus)?bildung$|^education and training$/],
  ["project", /^(?:\p{L}+ ){0,2}projects?(?: (?:experience|work|works|portfolio))?$|^(?:\p{L}+ )?projekte?$|^portfolio$/u],
  ["experience", /^(?:(?:work|working|professional|relevant|employment|job|industry|practical|internship|volunteer(?:ing)?|teaching|research|leadership) )?(?:experiences?|history)$|^employment$|^internships?$|^work$|^volunteer(?:ing)?(?: work)?$|^(?:berufs|praktische |arbeits)?erfahrung(?:en)?$|^(?:beruflicher )?werdegang$|^praktika$|^extracurricular activities$|^ehrenamt(?:liches engagement)?$|^experience and projects$/],
  ["language", /^languages?(?: (?:skills?|proficiency|known|competenc\p{L}+))?$|^sprachen$|^sprachkenntnisse$|^linguistic (?:skills|proficiency)$/u],
  ["skill", /^(?:\p{L}+ ){0,2}(?:skills?|competenc(?:e|es|ies)|expertise|proficienc(?:y|ies))(?: (?:set|sets|summary|highlights))?$|^skills (?:and|&) \p{L}+$|^technologies$|^(?:technical )?tools(?: and technologies)?$|^tech(?:nology)? stack$|^programming languages$|^(?:\p{L}+[- ])*kenntnisse$|^fähigkeiten$|^kompetenzen$/u],
  ["course", /^(?:\p{L}+ )?(?:certificat(?:e|es|ion|ions)|licen[cs]es?|courses?|coursework|trainings?|zertifikate|weiterbildung(?:en)?|kurse)(?: and (?:certificat(?:e|es|ion|ions)|courses?|trainings?|licen[cs]es?))?$/u],
  ["private", /^(?:personal|contact|private) (?:information|info|details?|data|profile)$|^contacts?(?: me)?$|^persönliche (?:daten|angaben)$|^kontakt(?:daten)?$|^references?$|^referees?$|^referenzen$|^declaration$|^signature$|^marital status$/],
  ["other", /^(?:\p{L}+ )?(?:hobb(?:y|ies)|interests?|awards?|achievements?|honou?rs?|publications?|activities|scholarships?|memberships?|patents?|links|interessen|auszeichnungen|publikationen)(?: and \p{L}+)?$|^(?:hobbies|interests|awards|honou?rs|achievements) (?:and|&) \p{L}+$/u],
];

export function readHeading(text: string): Section | null {
  if (text.length > 60 || text.includes("\t")) return null;
  // "E D U C A T I O N" becomes "EDUCATION".
  const joined = /^(?:\p{L} ){3,}\p{L}$/u.test(text) ? text.replaceAll(" ", "") : text;
  const clean = joined
    .toLowerCase()
    .replace(/^[\d.\s)]+|[:\s._–—-]+$/g, "")
    .replace(/\s*[&+/]\s*|\s+und\s+/g, " and ")
    .trim();
  const found = headings.find(([, pattern]) => pattern.test(clean));
  if (found) return found[0];
  // "Skills and Interests": the first half decides.
  const [half, ...rest] = clean.split(" and ");
  if (rest.length !== 1) return null;
  const first = headings.find(([, pattern]) => pattern.test(half));
  const second = headings.find(([, pattern]) => pattern.test(rest[0]));
  return first && second ? first[0] : null;
}
