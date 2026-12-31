import { wholeWord } from "./words";

// Other spellings of the same city.
const cityNames: Record<string, string> = {
  munich: "München",
  muenchen: "München",
  cologne: "Köln",
  koeln: "Köln",
  nuremberg: "Nürnberg",
  nuernberg: "Nürnberg",
  dusseldorf: "Düsseldorf",
  duesseldorf: "Düsseldorf",
  hanover: "Hannover",
  brunswick: "Braunschweig",
  frankfurt: "Frankfurt am Main",
  "frankfurt a.m.": "Frankfurt am Main",
  "frankfurt/main": "Frankfurt am Main",
};

// These are places, but not cities.
const notCities = new Set([
  "germany", "deutschland", "de", "remote", "hybrid", "home office", "homeoffice",
  "europe", "europa", "eu", "worldwide", "germany-wide", "deutschlandweit", "bundesweit",
  "bavaria", "bayern", "hesse", "hessen", "saxony", "sachsen", "baden-württemberg",
  "north rhine-westphalia", "nordrhein-westfalen", "nrw", "lower saxony", "niedersachsen",
  "rhineland-palatinate", "rheinland-pfalz", "saarland", "brandenburg", "thuringia",
  "thüringen", "schleswig-holstein", "saxony-anhalt", "sachsen-anhalt",
  "mecklenburg-vorpommern",
]);

export function readCity(location: string | null): string | null {
  if (!location) return null;
  const clean = location.replace(/frankfurt\s*\/\s*main/i, "Frankfurt am Main");

  for (const part of clean.split(/[,;|/()]|\s[-–]\s/)) {
    const name = part.replace(/(?<!\p{N})(?:D-)?\d{5}(?!\p{N})/u, "").trim();
    if (!/\p{L}{2}/u.test(name)) continue;

    const key = name.toLowerCase();
    if (notCities.has(key)) continue;
    return cityNames[key] ?? name;
  }
  return null;
}

const remoteWord = wholeWord("remote(?!\\s+(?:sensing|support))|home[\\s-]?office");
const hybridWord = wholeWord("hybrid\\p{L}*");
const fullyRemote =
  /(?:100\s?%|fully|completely|vollständig|komplett)\s+remote|remote[\s-](?:first|only)/i;
const notRemote =
  /(?<!\p{L})(?:no|not|kein|keine|nicht)\s+(?:a\s+)?(?:remote|home[\s-]?office)|on[\s-]?site\s+only|(?:nur|ausschließlich)\s+vor\s+ort/iu;

// null means the post does not say it clearly.
export function readRemote(
  title: string,
  location: string | null,
  text: string,
): boolean | null {
  if (notRemote.test(text)) return false;

  const headline = `${title}\n${location ?? ""}`;
  if (remoteWord.test(headline) && !hybridWord.test(headline)) return true;
  return fullyRemote.test(text) ? true : null;
}
