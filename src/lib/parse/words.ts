// "\b" in JavaScript does not know letters like ä or ß, so we use our own
// word edges. They stop "KI" from matching inside "Kiel".
const START = "(?<![\\p{L}\\p{N}])";
const END = "(?![\\p{L}\\p{N}])";

export function wholeWord(pattern: string, flags = "iu"): RegExp {
  return new RegExp(`${START}(?:${pattern})${END}`, flags);
}
