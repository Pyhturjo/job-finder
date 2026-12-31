const TIMEOUT_MS = 15_000;
const PAUSE_MS = 1_000;
const MAX_RETRIES = 2;

export const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export type GetJson = (url: string) => Promise<unknown>;

// Makes a function that loads JSON politely: one request at a time, with a
// pause between requests. Use one of these per website.
export function createGetJson(load: typeof fetch = fetch, pause = wait): GetJson {
  let firstRequest = true;

  async function request(url: string): Promise<Response> {
    if (!firstRequest) await pause(PAUSE_MS);
    firstRequest = false;
    return load(url, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }

  return async function getJson(url) {
    for (let attempt = 0; ; attempt += 1) {
      const isLast = attempt === MAX_RETRIES;
      try {
        const response = await request(url);
        if (response.ok) return await response.json();

        // Trying again only helps when the website is busy or broken.
        const isTemporary = response.status === 429 || response.status >= 500;
        if (isLast || !isTemporary) {
          throw new HttpError(`The website answered with error ${response.status}.`);
        }
      } catch (error) {
        if (error instanceof HttpError || isLast) throw error;
      }
    }
  };
}

class HttpError extends Error {}
