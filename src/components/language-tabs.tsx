import Link from "next/link";
import type { DocumentLanguage } from "@/lib/tailor";
import { focusStyle } from "./styles";

const names = { en: "English", de: "German" } as const;

// Switches a CV or a letter between its English and its German version.
export function LanguageTabs({ path, current }: { path: string; current: DocumentLanguage }) {
  return (
    <nav aria-label="Language" className="mb-5 inline-flex rounded-lg border border-line bg-white p-1">
      {(["en", "de"] as const).map((language) => (
        <Link
          key={language}
          href={`${path}?language=${language}`}
          aria-current={language === current ? "page" : undefined}
          className={`inline-flex min-h-10 items-center rounded-md px-4 text-sm font-medium ${focusStyle} ${
            language === current ? "bg-brand text-white" : "hover:text-brand"
          }`}
        >
          {names[language]}
        </Link>
      ))}
    </nav>
  );
}
