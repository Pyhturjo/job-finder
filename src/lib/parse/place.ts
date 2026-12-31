import type { RawJob } from "@/lib/sources/types";
import { wholeWord } from "./words";

// Other spellings of the same city.
const cityNames: Record<string, string> = {
  berlijn: "Berlin",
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
};

// Used to find the city in "Berlin Office" or "Café Glockenbach München".
const bigCities = [
  "Berlin", "Hamburg", "München", "Köln", "Frankfurt", "Stuttgart", "Düsseldorf", "Leipzig",
  "Dortmund", "Essen", "Bremen", "Dresden", "Hannover", "Nürnberg", "Duisburg", "Bochum",
  "Wuppertal", "Bielefeld", "Bonn", "Münster", "Mannheim", "Karlsruhe", "Augsburg", "Wiesbaden",
  "Aachen", "Braunschweig", "Kiel", "Chemnitz", "Magdeburg", "Freiburg", "Mainz", "Lübeck",
  "Erfurt", "Rostock", "Kassel", "Saarbrücken", "Potsdam", "Darmstadt", "Heidelberg",
  "Regensburg", "Paderborn", "Ingolstadt", "Würzburg", "Ulm", "Wolfsburg", "Heilbronn",
  "Göttingen", "Jena", "Erlangen", "Konstanz", "Passau", "Bayreuth", "Bamberg",
];
// "Saarbrücken" can also be written "Saarbruecken" or "Saarbrucken".
function spellings(name: string): string[] {
  const lower = name.toLowerCase();
  const long = lower.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
  const short = lower.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u");
  return [lower, long, short];
}

const cityKeys = new Map<string, string>();
for (const name of bigCities) {
  const fullName = cityNames[name.toLowerCase()] ?? name;
  for (const spelling of spellings(name)) cityKeys.set(spelling, fullName);
}
for (const [spelling, name] of Object.entries(cityNames)) cityKeys.set(spelling, name);

const germanStates = [
  "bavaria", "bayern", "hesse", "hessen", "saxony", "sachsen", "baden-württemberg",
  "north rhine-westphalia", "nordrhein-westfalen", "nrw", "lower saxony", "niedersachsen",
  "rhineland-palatinate", "rheinland-pfalz", "saarland", "brandenburg", "thuringia",
  "thüringen", "schleswig-holstein", "saxony-anhalt", "sachsen-anhalt",
  "mecklenburg-vorpommern",
];
const germanyNames = ["germany", "deutschland", "duitsland", "allemagne", "deutschlandweit", "bundesweit"];

// These are places, but not cities.
const notCities = new Set([
  ...germanStates,
  ...germanyNames,
  "de", "remote", "remote job", "hybrid", "home office", "homeoffice", "germany-wide",
  "europe", "europa", "eu", "worldwide",
  "headquarter", "headquarters", "hq", "head office", "main office", "zentrale",
]);

const germanPlace = wholeWord(
  [...germanyNames, ...germanStates, ...cityKeys.keys()]
    .map((name) => name.replaceAll(".", "\\."))
    .join("|"),
);
// All country names in English and German, from the list built into JavaScript.
function countryNames(): string[] {
  const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  const codes = letters.flatMap((a) => letters.map((b) => a + b));
  return ["en", "de"].flatMap((language) => {
    const names = new Intl.DisplayNames([language], { type: "region", fallback: "none" });
    return codes
      .filter((code) => code !== "DE" && code !== "EU" && code !== "ZZ")
      .map((code) => names.of(code)?.toLowerCase())
      .filter((name) => name !== undefined);
  });
}

// Many posts name only a city, so we also need the ones from the real data.
const foreignPlace = wholeWord(
  [
    ...countryNames().map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    "netherlands", "nederland", "niederlande", "amsterdam", "rotterdam", "utrecht", "den haag",
    "delft", "eindhoven", "france", "frankreich", "paris", "bordeaux", "lyon", "marseille",
    "toulouse", "lille", "nantes", "île[- ]de[- ]france", "occitanie", "united kingdom", "uk",
    "england", "scotland", "london", "oxford", "cambridge", "manchester", "edinburgh",
    "switzerland", "schweiz", "suisse", "zürich", "zurich", "lausanne", "geneva", "genève", "genf",
    "bern", "basel", "zug", "nyon", "st\\. gallen", "austria", "österreich", "vienna", "wien",
    "belgium", "belgien", "brussels", "luxembourg", "spain", "spanien", "madrid", "barcelona",
    "portugal", "lisbon", "italy", "italien", "poland", "polen", "ireland", "dublin", "denmark",
    "sweden", "usa", "new york", "san francisco", "boston", "toronto", "warsaw", "warschau",
    "krakow", "prague", "prag", "budapest", "bucharest", "sofia", "athens", "istanbul", "milan",
    "rome", "stockholm", "copenhagen", "oslo", "helsinki", "tel aviv", "dubai", "singapore",
    "tokyo", "bangalore", "sydney", "são paulo", "mexico city",
  ].join("|"),
);

// null = we can't tell, for example "Remote" or a small town we don't know.
export function readIsInGermany(location: string | null): boolean | null {
  if (!location) return null;
  if (germanPlace.test(location)) return true;
  return foreignPlace.test(location) ? false : null;
}

function cityInside(name: string): string | null {
  const words = name.toLowerCase().split(/\s+/);
  const last = cityKeys.get(words[words.length - 1]);
  // "Garching bei München" is its own town.
  if (last && !/^(?:bei|b\.|am|near)$/.test(words[words.length - 2] ?? "")) return last;
  return cityKeys.get(words[0]) ?? null;
}

export function readCity(location: string | null): string | null {
  if (!location) return null;
  const clean = location.replace(/frankfurt\s*\/\s*main/i, "Frankfurt am Main");

  const postcode = /(?<!\p{N})(?:D-)?\d{5}(?!\p{N})/u;
  const parts = clean
    .split(/[,;|/()&]|\s[-–]\s/)
    .map((part) => ({
      name: part.replace(postcode, "").trim(),
      hasPostcode: postcode.test(part),
    }))
    .filter(
      ({ name }) =>
        /\p{L}{2}/u.test(name) &&
        !notCities.has(name.toLowerCase()) &&
        !/(?<!\p{L})(?:GmbH|AG|SE|KG)$/u.test(name),
    );

  // A city we know is the safest, then the name next to a postcode. This way
  // "Hauptstraße 5, 10245 Berlin" gives Berlin and not the street.
  for (const { name } of parts) {
    const known = cityKeys.get(name.toLowerCase()) ?? cityInside(name);
    if (known) return known;
  }
  const best =
    parts.find((part) => part.hasPostcode) ?? parts.find(({ name }) => !/\d/.test(name));
  return best?.name ?? null;
}

const remoteWord = wholeWord("remote(?!\\s+(?:sensing|support))|home[\\s-]?office");
const hybridWord = wholeWord("hybrid\\p{L}*");
const fullyRemote =
  /(?:100\s?%|fully|completely|vollständig|komplett)\s+remote|remote[\s-](?:first|only)/i;
const notRemote =
  /(?<!\p{L})(?:no|not|kein|keine|nicht)\s+(?:a\s+)?(?:remote|home[\s-]?office)|on[\s-]?site\s+only|(?:nur|ausschließlich)\s+vor\s+ort/iu;

// "Hybrid" alone can also be a car or a cloud, so it needs a word about work.
const partlyRemote = new RegExp(
  [
    "hybrid\\p{L}*[\\s-]+(?:\\p{L}+\\s+)?(?:arbeit|work|office|setup|zusammenarbeit|team)",
    "(?:arbeite[nt]?|work(?:ing)?)\\s+hybrid",
    "mobile[smnr]?\\s+(?:arbeit|work)|mobilarbeit|mobile\\s+office",
    "home[\\s-]?office|work(?:ing)?\\s+from\\s+home",
    "(?:teilweise|partly|partially)\\s+remote|remote[\\s-]?(?:arbeit|work|days?|tage?|anteil|option)",
  ].join("|"),
  "iu",
);
const atTheOffice =
  /anwesenheit\s+vor\s+ort|präsenz(?:pflicht|tätigkeit)|vor\s+ort\s+im\s+büro|on[\s-]?site\s+(?:position|role|job)|in[\s-]person\s+(?:position|role|job)/iu;

// Remote, hybrid (home and office) or on-site. null = the post does not say it.
export function readWorkplace(
  title: string,
  location: string | null,
  text: string,
): RawJob["workplace"] {
  if (notRemote.test(text)) return "onsite";

  const headline = `${title}\n${location ?? ""}`;
  if (hybridWord.test(headline)) return "hybrid";
  if (remoteWord.test(headline)) return "remote";
  if (fullyRemote.test(text)) return "remote";
  if (partlyRemote.test(text)) return "hybrid";
  return atTheOffice.test(text) ? "onsite" : null;
}
