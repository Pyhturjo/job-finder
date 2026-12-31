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
const cityKeys = new Map([
  ...bigCities.map((name) => [name.toLowerCase(), cityNames[name.toLowerCase()] ?? name] as const),
  ...Object.entries(cityNames),
]);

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
]);

const germanPlace = wholeWord(
  [...germanyNames, ...germanStates, ...cityKeys.keys()]
    .map((name) => name.replaceAll(".", "\\."))
    .join("|"),
);
// Arbeitnow also has jobs in other countries. The list has the places that
// showed up in its real data.
const foreignPlace = wholeWord(
  [
    "netherlands", "nederland", "niederlande", "amsterdam", "rotterdam", "utrecht", "den haag",
    "delft", "eindhoven", "france", "frankreich", "paris", "bordeaux", "lyon", "marseille",
    "toulouse", "lille", "nantes", "île[- ]de[- ]france", "occitanie", "united kingdom", "uk",
    "england", "scotland", "london", "oxford", "cambridge", "manchester", "edinburgh",
    "switzerland", "schweiz", "suisse", "zürich", "zurich", "lausanne", "geneva", "genève", "genf",
    "bern", "basel", "zug", "nyon", "st\\. gallen", "austria", "österreich", "vienna", "wien",
    "belgium", "belgien", "brussels", "luxembourg", "spain", "spanien", "madrid", "barcelona",
    "portugal", "lisbon", "italy", "italien", "poland", "polen", "ireland", "dublin", "denmark",
    "sweden", "usa", "united states", "india",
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

  for (const part of clean.split(/[,;|/()&]|\s[-–]\s/)) {
    const name = part.replace(/(?<!\p{N})(?:D-)?\d{5}(?!\p{N})/u, "").trim();
    if (!/\p{L}{2}/u.test(name)) continue;

    const key = name.toLowerCase();
    if (notCities.has(key)) continue;
    return cityKeys.get(key) ?? cityInside(name) ?? name;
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
