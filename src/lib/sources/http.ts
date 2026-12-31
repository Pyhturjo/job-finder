const TIMEOUT_MS = 15_000;
const PAUSE_MS = 1_000;
const MAX_RETRIES = 2;

export const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export class HttpError extends Error {
  constructor(readonly status: number) {
    super(`The website answered with error ${status}.`);
  }
}

// With a "body" the request is a POST. Workday needs that for a search.
type JsonOptions = { headers?: Record<string, string>; body?: unknown };

export type Http = {
  getJson: (url: string, options?: JsonOptions) => Promise<unknown>;
  getText: (url: string) => Promise<string>;
};

// "a.recruitee.com" and "b.recruitee.com" are the same website.
function websiteOf(url: string): string {
  return new URL(url).hostname.split(".").slice(-2).join(".");
}

// Loads pages politely: one request at a time, with a pause between two
// requests to the same website.
export function createHttp(load: typeof fetch = fetch, pause = wait): Http {
  const visited = new Set<string>();

  async function request<T>(
    url: string,
    read: (response: Response) => Promise<T>,
    { headers, body }: JsonOptions = {},
  ): Promise<T> {
    const website = websiteOf(url);
    for (let attempt = 0; ; attempt += 1) {
      if (visited.has(website)) await pause(PAUSE_MS);
      visited.add(website);

      try {
        const response = await load(url, {
          cache: "no-store",
          method: body === undefined ? "GET" : "POST",
          headers: { ...headers, ...(body !== undefined && { "Content-Type": "application/json" }) },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) throw new HttpError(response.status);
        return await read(response);
      } catch (error) {
        // Trying again only helps when the website is busy, broken or offline.
        const isPermanent =
          error instanceof HttpError && error.status !== 429 && error.status < 500;
        if (isPermanent || attempt === MAX_RETRIES) throw error;
      }
    }
  }

  return {
    getJson: (url, options) => request(url, (response) => response.json(), options),
    getText: (url) => request(url, (response) => response.text()),
  };
}

// Some systems have a second address for the same company. We try the next one
// when the first does not exist.
export async function firstThatExists<T>(
  urls: string[],
  load: (url: string) => Promise<T>,
): Promise<T> {
  for (const [index, url] of urls.entries()) {
    try {
      return await load(url);
    } catch (error) {
      const isMissing = error instanceof HttpError && error.status === 404;
      if (!isMissing || index === urls.length - 1) throw error;
    }
  }
  throw new Error("There is no address to try.");
}
