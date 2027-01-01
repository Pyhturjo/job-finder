export type LoginSettings =
  | { kind: "off" }
  | { kind: "incomplete"; missing: string[] }
  | { kind: "on"; url: string; key: string; email: string };

type Env = Record<string, string | undefined>;

// The login can only be off while you work on the app on your own computer
// (npm run dev). Everywhere else, a forgotten setting closes the app instead of
// opening it to everybody.
export function readLoginSettings(env: Env = process.env): LoginSettings {
  const names = ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "ALLOWED_EMAIL"] as const;
  const missing: string[] = names.filter((name) => !env[name]?.trim());
  const isOwnComputer = env.NODE_ENV === "development" && !env.VERCEL;
  if (missing.length === names.length && isOwnComputer) return { kind: "off" };

  const url = env.SUPABASE_URL?.trim().replace(/\/+$/, "") ?? "";
  const key = env.SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";
  // Only http on your own computer is fine: the password goes to this address.
  if (url && !/^(?:https:\/\/[\w.-]+|http:\/\/localhost)(?::\d+)?$/.test(url)) missing.push("SUPABASE_URL");
  // The secret key can do everything in the database. The app never needs it.
  if (key.startsWith("sb_secret_")) missing.push("SUPABASE_PUBLISHABLE_KEY");
  if (missing.length > 0) return { kind: "incomplete", missing };
  return { kind: "on", url, key, email: cleanEmail(env.ALLOWED_EMAIL) };
}

const cleanEmail = (email: unknown) => (typeof email === "string" ? email.trim().toLowerCase() : "");

export function isAllowedEmail(email: unknown, allowed: string): boolean {
  return allowed !== "" && cleanEmail(email) === allowed;
}

// Where to go after the login. Only pages of this app: a link with another
// website in it must not send you there.
export function safeNextPage(next: unknown): string {
  if (typeof next !== "string" || !/^\/(?![/\\])[^\\\s]*$/.test(next)) return "/";
  return next === "/login" || /^\/login[/?]/.test(next) ? "/" : next;
}
