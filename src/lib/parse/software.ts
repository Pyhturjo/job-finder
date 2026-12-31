import { wholeWord } from "./words";

// These contain a software word but are other kinds of work.
const otherWork =
  /(geschäfts|personal|organisations|unternehmens|projekt|hardware)entwickl\p{L}*|business\s+develop\p{L}*|(civil|mechanical|electrical|quality|manufacturing|industrial|structural|aerospace|chemical|sales)\s+engineer\p{L}*/giu;

// In a job like "Sales Operations Cloud" the cloud is only the product.
const businessWork = wholeWord(
  "marketing|sales|customer\\s+success|business\\s+develop\\p{L}*|design(?:er)?|finance|accounting|legal|strateg\\p{L}*|vertrieb\\p{L}*|recruit\\p{L}*|content|social\\s+media|ads|account\\s+manage\\p{L}*",
);
const productWords = [/cloud/i, /embedded/i, wholeWord("mobile|web"), wholeWord("ai|ki")];

const clearWords = [
  /software/i,
  /developer/i,
  /entwickler/i,
  /back[\s-]?end/i,
  /front[\s-]?end/i,
  /full[\s-]?stack/i,
  /dev[\s-]?ops/i,
  /machine[\s-]learning/i,
  /testautomatisierung/i,
  wholeWord("web\\p{L}+"),
  /database|datenbank/i,
  /informatik/i,
  wholeWord("data"),
  wholeWord("qa"),
];

// These are only trusted in the title. As a tag, "Engineering" can mean anything.
const titleOnlyWords = [/engineer/i, /entwicklung/i];

export function isSoftwareJob(title: string, tags: string[] = []): boolean {
  const cleanTitle = title.replace(otherWork, " ");
  const isBusiness = businessWork.test(title);
  const softwareWords = isBusiness ? clearWords : [...clearWords, ...productWords];
  const titleMatches = [...softwareWords, ...titleOnlyWords].some((word) =>
    word.test(cleanTitle),
  );
  if (titleMatches) return true;

  // The title clearly names other work, so tags can't change that.
  if (isBusiness || cleanTitle !== title) return false;

  return tags.some((tag) => {
    const cleanTag = tag.replace(otherWork, " ");
    return softwareWords.some((word) => word.test(cleanTag));
  });
}
