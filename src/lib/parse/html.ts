const namedCharacters: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "—", ndash: "–",
  bull: "•", hellip: "…", euro: "€", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö",
  Uuml: "Ü", szlig: "ß", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", bdquo: "„",
};

// Turns "&amp;" into "&" and "&#39;" into "'".
export function decodeCharacters(text: string): string {
  return text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w{2,8}));/gi, (whole, decimal, hex, name) => {
    if (name) return namedCharacters[name] ?? whole;
    const code = decimal ? Number(decimal) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

// Some posts arrive with their tags written as text: "&lt;li&gt;" and not "<li>".
export function repairHtml(html: string): string {
  return /&lt;\/?(?:p|li|ul|div|strong|br|h[1-6])\b/i.test(html)
    ? decodeCharacters(html)
    : html;
}

// Makes plain text for reading and searching. This is not a safety filter:
// text made here must be shown as text, never as HTML.
export function htmlToText(html: string): string {
  const withoutTags = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<\/?(?:p|div|br|ul|ol|h[1-6]|tr|table|section|hr)\b[^>]*>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "");

  return decodeCharacters(withoutTags)
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
