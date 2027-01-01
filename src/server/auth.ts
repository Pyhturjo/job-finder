import { type CookieMethodsServer, createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { isAllowedEmail, type LoginSettings, readLoginSettings } from "@/lib/login";

type LoginOn = Extract<LoginSettings, { kind: "on" }>;

export function createAuthClient({ url, key }: LoginOn, methods: CookieMethodsServer) {
  return createServerClient(url, key, {
    cookies: methods,
    // "httpOnly": no script in the page can read the login.
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    },
  });
}

type AuthClient = ReturnType<typeof createAuthClient>;

// getClaims checks the signature of the login, so nobody can write their own.
export async function hasAllowedLogin(client: AuthClient, settings: LoginOn): Promise<boolean> {
  try {
    const { data, error } = await client.auth.getClaims();
    return !error && isAllowedEmail(data?.claims.email, settings.email);
  } catch {
    return false;
  }
}

// For pages, actions and routes.
export async function openAuth(settings: LoginOn): Promise<AuthClient> {
  const store = await cookies();
  return createAuthClient(settings, {
    getAll: () => store.getAll(),
    setAll: (changes) => {
      try {
        for (const { name, value, options } of changes) store.set(name, value, options);
      } catch {
        // A page can't change cookies. src/proxy.ts already did it before the page.
      }
    },
  });
}

// "cache" keeps the answer for one visit, so a page with many parts asks once.
export const isLoggedIn = cache(async (): Promise<boolean> => {
  // Ask on every visit. Without this line, Next.js can build a page once with the
  // answer "not logged in" and then show that to everybody, also after the login.
  await connection();
  const settings = readLoginSettings();
  if (settings.kind === "off") return true;
  if (settings.kind === "incomplete") return false;
  return hasAllowedLogin(await openAuth(settings), settings);
});

// The first line of every page and every server action. Actions have their own
// address, so a check on the page alone would not protect them. Keep it outside
// of "try": redirect works by throwing an error.
export async function requireLogin(): Promise<void> {
  if (!(await isLoggedIn())) redirect("/login");
}

// The same for routes, which answer with data and not with a page.
export async function refuseWithoutLogin(): Promise<Response | null> {
  if (await isLoggedIn()) return null;
  return new Response("Please log in first.", { status: 401, headers: { "cache-control": "no-store" } });
}
