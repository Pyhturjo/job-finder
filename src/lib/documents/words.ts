import type { workPermits } from "@/db/schema";
import { levelLabels } from "../cv";
import type { DocumentLanguage } from "../tailor";

// The fixed words of the CV and the letter in both languages.
export const cvWords = {
  en: {
    file: "CV", profile: "Profile", education: "Education", skills: "Skills", projects: "Projects",
    experience: "Experience", languages: "Languages", personal: "Personal details",
    address: "Address", phone: "Phone", email: "Email", links: "Links", available: "Available",
    permit: "Work permit", today: "today", native: "Native speaker",
  },
  de: {
    file: "Lebenslauf", profile: "Profil", education: "Ausbildung", skills: "Kenntnisse",
    projects: "Projekte", experience: "Berufserfahrung", languages: "Sprachen",
    personal: "Persönliche Daten", address: "Adresse", phone: "Telefon", email: "E-Mail",
    links: "Links", available: "Verfügbar", permit: "Arbeitserlaubnis", today: "heute", native: "Muttersprache",
  },
} as const;

const locale = { en: "en-GB", de: "de-DE" } as const;

// "Oct 2024" in English and "10/2024" in German, or only the year.
export function writeCvMonth(month: string, language: DocumentLanguage): string {
  const [year, number] = month.split("-");
  if (!number) return year;
  if (language === "de") return `${number}/${year}`;
  const date = new Date(`${month}-01T00:00:00Z`);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function writePeriod(
  { startMonth, endMonth }: { startMonth: string | null; endMonth: string | null },
  language: DocumentLanguage,
): string {
  if (!startMonth || startMonth === endMonth) return endMonth ? writeCvMonth(endMonth, language) : "";
  const end = endMonth ? writeCvMonth(endMonth, language) : cvWords[language].today;
  return `${writeCvMonth(startMonth, language)} – ${end}`;
}

export const writeLevel = (level: string, language: DocumentLanguage) =>
  level === "native" ? cvWords[language].native : (levelLabels[level as keyof typeof levelLabels] ?? level);

export function writeDay(day: string, language: DocumentLanguage): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(locale[language], {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

export type Person = {
  fullName: string | null; email: string | null; phone: string | null; address: string | null;
  links: string[]; availableFrom: string | null; maxHours: number;
  workPermit: (typeof workPermits)[number] | null;
};

// The CV only names a permit that you have.
const permitTexts = {
  student: {
    en: "residence permit for studies, 140 full or 280 half days of work a year",
    de: "Aufenthaltserlaubnis zum Studium, 140 volle oder 280 halbe Arbeitstage im Jahr",
  },
  unrestricted: { en: "no limits on working in Germany", de: "unbeschränkt für Deutschland" },
} as const;

export const writePermit = ({ workPermit }: Pick<Person, "workPermit">, language: DocumentLanguage) =>
  workPermit === null || workPermit === "not_yet" ? null : permitTexts[workPermit][language];

// "from 1 March 2027, up to 20 hours a week"
export function writeAvailability(person: Person, language: DocumentLanguage): string {
  const { availableFrom, maxHours } = person;
  const from = availableFrom && writeDay(availableFrom, language);
  const parts =
    language === "de"
      ? [from && `ab ${from}`, `bis zu ${maxHours} Stunden pro Woche`]
      : [from && `from ${from}`, `up to ${maxHours} hours a week`];
  return parts.filter(Boolean).join(", ");
}
