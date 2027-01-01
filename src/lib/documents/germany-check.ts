import type { CvContent } from "../tailor";
import { type Person, writeAvailability, writePermit } from "./words";

export type CheckPoint = { name: string; isFine: boolean; text: string; href: string };

// What employers in Germany want to see at once from an international student.
export function checkForGermany(
  content: CvContent,
  person: Person & { germanLevel: string | null },
): CheckPoint[] {
  const permit = writePermit(person, "en");
  const german = content.languages.find((language) => /german|deutsch/i.test(language.title));
  const isSame = !person.germanLevel || german?.level === person.germanLevel || german?.level === "native";
  return [
    {
      name: "Work permit",
      isFine: permit !== null,
      text:
        permit ??
        (person.workPermit === "not_yet"
          ? "you don't have it yet, so the CV says nothing. Choose it as soon as you have it."
          : "not set."),
      href: "/cv/contact",
    },
    {
      name: "Hours and start",
      isFine: person.availableFrom !== null,
      text: writeAvailability(person, "en") + (person.availableFrom ? "" : ". The start date is missing."),
      href: "/cv/contact",
    },
    {
      name: "German level",
      isFine: Boolean(german) && isSame,
      text: !german
        ? "not in this CV. Add it in My CV, or tick it again below."
        : isSame
          ? german.level
          : `this CV says ${german.level}, but Settings says ${person.germanLevel}.`,
      href: "/cv",
    },
  ];
}
