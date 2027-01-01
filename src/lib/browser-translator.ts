// Chrome and Edge can translate on the computer itself, for free. TypeScript
// does not know this feature yet, so we describe the part we use.
type BrowserTranslator = {
  translate: (text: string) => Promise<string>;
  destroy: () => void;
};
type TranslatorFeature = {
  create: (options: {
    sourceLanguage: string;
    targetLanguage: string;
    signal: AbortSignal;
    monitor: (monitor: EventTarget) => void;
  }) => Promise<BrowserTranslator>;
};
export type Translate = (text: string) => Promise<string>;

const MAX_WAIT_MS = 5 * 60_000;

export const noTranslator = "This browser can't translate here. Use Chrome or Edge on a computer.";

// Gives "work" a function that translates, and tidies up after it. The answer is
// null when this browser can't translate.
export async function withTranslator<T>(
  from: "de" | "en",
  to: "de" | "en",
  onProgress: (message: string) => void,
  work: (translate: Translate) => Promise<T>,
): Promise<T | null> {
  const feature = (globalThis as { Translator?: TranslatorFeature }).Translator;
  if (!feature) return null;

  onProgress("Preparing the translation. The first time can take a few minutes.");
  const translator = await feature.create({
    sourceLanguage: from,
    targetLanguage: to,
    signal: AbortSignal.timeout(MAX_WAIT_MS),
    monitor: (monitor) =>
      monitor.addEventListener("downloadprogress", (event) => {
        const percent = Math.round((event as ProgressEvent).loaded * 100);
        onProgress(`Downloading the language files: ${percent}%`);
      }),
  });
  try {
    return await work((text) => translator.translate(text));
  } finally {
    translator.destroy();
  }
}
