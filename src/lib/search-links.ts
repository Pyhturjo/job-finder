// These open the search on LinkedIn and Indeed in your browser. The app does
// not read these websites, because their rules don't allow that.
export function searchLinks(words: string, city: string) {
  const linkedIn = new URLSearchParams({
    keywords: words,
    location: city ? `${city}, Germany` : "Germany",
  });
  const indeed = new URLSearchParams({ q: words, l: city || "Deutschland" });
  return [
    { name: "LinkedIn", url: `https://www.linkedin.com/jobs/search/?${linkedIn}` },
    { name: "Indeed", url: `https://de.indeed.com/jobs?${indeed}` },
  ];
}
