import { wholeWord } from "./words";

// These contain a software word but are other kinds of work.
const otherWork = new RegExp(
  [
    "(?:geschäfts|personal|organisations|unternehmens|projekt|hardware)entwickl\\p{L}*",
    "business\\s+develop\\p{L}*",
    "(?:civil|mechanical|electrical|quality|manufacturing|industrial|structural|aerospace|chemical|sales)\\s+engineer\\p{L}*",
    "(?:sps|plc|cnc)[\\s-]*programmier\\p{L}*",
    "(?:data|daten)[\\s-]?(?:protection|schutz|center|erfassung|pflege)\\p{L}*",
    "master\\s+data",
  ].join("|"),
  "giu",
);

// In a job like "Sales Operations Cloud" the cloud is only the product.
const businessWork = wholeWord(
  "marketing|sales|customer\\s+success|business\\s+develop\\p{L}*|design(?:er)?|finance|accounting|legal|strateg\\p{L}*|vertrieb\\p{L}*|recruit\\p{L}*|content|social\\s+media|ads|account\\s+manage\\p{L}*|produktmanage\\p{L}*|product\\s+manage\\p{L}*|einkauf|controlling|\\p{L}*redaktion|community",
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
  /programmier/i,
];

// These are only trusted in the title. As a tag, "Engineering" can mean anything.
const titleOnlyWords = [
  /engineer(?!ing)/i,
  wholeWord("(?:analytics|tracking|platform|automation|solutions?|product)\\s+engineering"),
  wholeWord("(?:(?:anwendungs|applikations|app|plattform|tool|system|it)-?)?entwicklung"),
];

// "Entwicklung" and "Engineer" are also used for cars and machines.
const machineWork =
  /antrieb|motor|fahrzeug|karosserie|elektris|elektronik|elektrotechnik|mechan|mechatronik|maschine|konstruktion|werkstoff|sensor|hochvolt|messtechnik|bauingenieur|wasserbau|steuergerät|forschung|versuch|agrar|landing gear|hardware|normung|benchmarking|vertriebs|sicherheitstechnik|(?<!\p{L})(?:cad|chassis|bau)(?!\p{L})/iu;

export function isSoftwareJob(title: string, tags: string[] = []): boolean {
  const cleanTitle = title.replace(otherWork, " ");
  const isBusiness = businessWork.test(title);
  const softwareWords = isBusiness ? clearWords : [...clearWords, ...productWords];
  const titleWords = machineWork.test(title) ? [] : titleOnlyWords;
  const titleMatches = [...softwareWords, ...titleWords].some((word) => word.test(cleanTitle));
  if (titleMatches) return true;

  // The title clearly names other work, so tags can't change that.
  if (isBusiness || cleanTitle !== title) return false;

  return tags.some((tag) => {
    const cleanTag = tag.replace(otherWork, " ");
    return softwareWords.some((word) => word.test(cleanTag));
  });
}
