import { wholeWord } from "./words";

// These contain a software word but are other kinds of work.
const otherWork =
  /(geschäfts|personal|organisations|unternehmens|projekt)entwickl\p{L}*|business\s+develop\p{L}*|(civil|mechanical|sales)\s+engineer\p{L}*/giu;

const clearWords = [
  /software/i,
  /developer/i,
  /entwickler/i,
  /back[\s-]?end/i,
  /front[\s-]?end/i,
  /full[\s-]?stack/i,
  /dev[\s-]?ops/i,
  /cloud/i,
  /machine[\s-]learning/i,
  /testautomatisierung/i,
  wholeWord("web\\p{L}*"),
  wholeWord("mobile"),
  wholeWord("data"),
  wholeWord("qa|ai|ki"),
];

// These are only trusted in the title. As a tag, "Engineering" can mean anything.
const titleOnlyWords = [/engineer/i, /entwicklung/i];

export function isSoftwareJob(title: string, tags: string[] = []): boolean {
  const cleanTitle = title.replace(otherWork, " ");
  const titleMatches = [...clearWords, ...titleOnlyWords].some((word) =>
    word.test(cleanTitle),
  );
  if (titleMatches) return true;

  // The title clearly names other work, so tags can't change that.
  if (cleanTitle !== title) return false;

  return tags.some((tag) => {
    const cleanTag = tag.replace(otherWork, " ");
    return clearWords.some((word) => word.test(cleanTag));
  });
}
