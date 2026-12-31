const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Some posts are plain text with small marks: "**bold**", "## Heading" and
// "- item". This turns them into simple HTML, like the posts from other sources.
export function textToHtml(text: string): string {
  if (/<\/?(?:p|li|ul|br|div|strong|h[1-6])\b[^>]*>/i.test(text)) return text; // it is HTML already

  return text
    .replace(/\\r?\\n|\\n/g, "\n") // some companies send "\n" as two letters
    .split(/\r?\n/)
    .map((line) => {
      const clean = escapeHtml(line.trim())
        .replace(/\*\*|__/g, "")
        .replace(/(^|\s)\*(\S(?:[^*]*\S)?)\*(?=$|[\s.,!?])/g, "$1$2")
        .replace(/\\([*_#\-.+&()[\]])/g, "$1")
        .trim();
      const heading = /^#{1,6}\s+(.+)$/.exec(clean);
      if (heading) return `<h3>${heading[1]}</h3>`;
      const item = /^(?:[-*•·●▪]|&gt;)\s*(\S.*)$/.exec(clean);
      if (item) return `<li>${item[1]}</li>`;
      return clean && `<p>${clean}</p>`;
    })
    .join("\n")
    .replace(/(?:<li>.*<\/li>\n*)+/g, (list) => `<ul>${list.trim()}</ul>\n`);
}
