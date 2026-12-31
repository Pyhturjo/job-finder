export type PostLanguage = "de" | "en";

const germanWords = new Set(
  "und der die das ist wir du dein deine ein eine für mit von bei zu im den dem auf oder sind nicht als uns unser sich dich werden".split(" "),
);
const englishWords = new Set(
  "and the is we you your a for with of at to are or not our be will this that from have us who their on".split(" "),
);

// Counts small common words. Returns null when the text is too short or mixed.
export function readLanguage(text: string): PostLanguage | null {
  let german = 0;
  let english = 0;
  for (const word of text.toLowerCase().match(/\p{L}+/gu) ?? []) {
    if (germanWords.has(word)) german += 1;
    if (englishWords.has(word)) english += 1;
  }

  if (german + english < 5) return null;
  if (german >= english * 2) return "de";
  if (english >= german * 2) return "en";
  return null;
}
