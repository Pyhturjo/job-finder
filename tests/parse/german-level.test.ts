import { describe, expect, it } from "vitest";
import { readGermanLevel } from "@/lib/parse/german-level";

describe("stated level", () => {
  it.each([
    ["Deutsch C1", "C1"],
    ["Deutschkenntnisse auf B2-Niveau", "B2"],
    ["German (min. C1) and English (B2)", "C1"],
    ["English C1, German B1", "B1"],
    ["German level B2-C1", "B2"],
    ["Fluent German (C2)", "C2"],
    ["Fließende Deutschkenntnisse", "C1"],
    ["Verhandlungssichere Deutschkenntnisse", "C1"],
    ["Du sprichst fließend Deutsch und Englisch", "C1"],
    ["Fluent in English and German", "C1"],
    ["German and English at C1 level", "C1"],
    ["Sehr gute Deutsch- und Englischkenntnisse", "C1"],
    ["Sehr gute Englischkenntnisse, gute Deutschkenntnisse", "B2"],
    ["Gute Deutschkenntnisse", "B2"],
    ["Gute Kenntnisse der deutschen Sprache", "B2"],
    ["Very good command of German and English", "C1"],
    ["Languages: German (C1), English (B2)", "C1"],
    ["Good German skills", "B2"],
    ["Grundkenntnisse in Deutsch", "A2"],
    ["Gute Grundkenntnisse in Deutsch", "A2"],
    ["Fluent English and basic German", "A2"],
    ["Du sprichst nahezu muttersprachlich Deutsch", "C1"],
    ["Sehr gutes Deutsch in Wort und Schrift", "C1"],
    ["Fluency in English and German is a must", "C1"],
    ["Sehr gute bis fliessende Deutsch- und Englischkenntnisse", "C1"],
    ["Fliessend Deutsch (Schweizerdeutsch von Vorteil) und gute Englischkenntnisse", "C1"],
    ["Du sprichst gut Deutsch", "B2"],
    ["Native German speaker", "C2"],
    ["Fluent written and spoken English and German.", "C1"],
    ["Du verfügst über hervorragende Deutschkenntnisse.", "C1"],
    ["Du schreibst auf Deutsch stilsicher und fehlerfrei", "C1"],
    ["Du bist Muttersprachler in Deutsch oder hast geschäftsfähige Deutschkenntnisse.", "C1"],
    ["German and English are a must, Docker skills are a plus. German B2.", "B2"],
    // The exact level is clearer than "good".
    ["Good German skills. We expect German at B1 level.", "B1"],
  ])("%s -> %s", (text, level) => {
    expect(readGermanLevel(text, null)).toEqual({ level, source: "stated" });
  });
});

describe("not required", () => {
  it.each([
    "German is a plus",
    "Fluent English, German is a plus",
    "Fluent English and German skills are a plus",
    "Deutschkenntnisse sind von Vorteil",
    "Fließende Englischkenntnisse; Deutsch ist ein starker Vorteil.",
    "Deutsch- und/oder Niederländischkenntnisse sowie Grundkenntnisse über Aktien sind von Vorteil.",
    "Gute Deutschkenntnisse sind wünschenswert",
    "Deutsch oder Englisch",
    "Sehr gute Deutsch- oder Englischkenntnisse",
    "Fluent in German or English",
    "No German required",
    "Deutschkenntnisse sind nicht erforderlich",
  ])("%s", (text) => {
    expect(readGermanLevel(text, null)).toEqual({ level: "none", source: "stated" });
  });
});

describe("not stated", () => {
  it("guesses B2 for a German post and says it is a guess", () => {
    expect(readGermanLevel("Wir suchen dich", "de")).toEqual({ level: "B2", source: "guessed" });
    for (const text of ["You communicate in German and English.", "You speak English and German"]) {
      expect(readGermanLevel(text, "en")).toEqual({ level: "B2", source: "guessed" });
    }
    for (const text of ["We work in German companies", "You speak German or want to learn it", "You speak German, which is a plus"]) {
      expect(readGermanLevel(text, "en").source).not.toBe("guessed");
    }
  });

  it.each([
    "We are looking for you",
    "Our office is in Germany, near Deutschland street",
    "We offer German lessons",
    "We offer excellent German classes",
    "We help with everything, from learning German to a relocation bonus",
    "Fluent English, Swiss German is a plus",
    "You are a student at a German university with good grades",
    "Gute Noten an einer deutschen Hochschule",
    "Good team player with German skills",
    "Fluent English is required",
    "German and fluent English",
    "You have good knowledge of the German market",
    // The post contradicts itself.
    "German B1 is enough. German C1 is required.",
  ])("unknown: %s", (text) => {
    expect(readGermanLevel(text, "en")).toEqual({ level: null, source: "unknown" });
  });
});

describe("sentences from real posts", () => {
  it.each([
    ["Sehr gute deutsche und englische Sprachkenntnisse runden dein Profil ab", "C1"],
    ["Gute englische und deutsche Sprachkenntnisse", "B2"],
    ["Du kannst dich gut auf Deutsch und Englisch verständigen (jeweils mindestens B2 Niveau)", "B2"],
    ["verfügst über sehr gute\nDeutschkenntnisse in Wort und Schrift", "C1"],
  ])("%s", (text, level) => {
    expect(readGermanLevel(text, "de")).toEqual({ level, source: "stated" });
  });
});
