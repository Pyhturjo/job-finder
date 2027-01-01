"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isAllowedEmail, readLoginSettings, safeNextPage } from "@/lib/login";
import { openAuth } from "@/server/auth";

export type LoginState = { email: string; message: string } | null;

const formSchema = z.object({
  email: z.string().trim().max(320),
  password: z.string().min(1).max(1000),
});

export async function logIn(_state: LoginState, form: FormData): Promise<LoginState> {
  const input = formSchema.safeParse(Object.fromEntries(form));
  const email = input.success ? input.data.email : "";
  // The same words for a wrong email and a wrong password, so that nobody can
  // find out which email belongs to this app.
  const refused = { email, message: "The email or the password is not right." };
  if (!input.success) return refused;

  const settings = readLoginSettings();
  if (settings.kind === "incomplete") return { email, message: "The login is not set up yet." };
  if (settings.kind === "on") {
    if (!isAllowedEmail(email, settings.email)) return refused;
    const { auth } = await openAuth(settings);
    const { data, error } = await auth.signInWithPassword({ email, password: input.data.password });
    if (error) {
      if (error.code === "invalid_credentials") return refused;
      console.error("The login failed:", error.code ?? error.name, error.status ?? "");
      if (error.status === 429) return { email, message: "Too many tries. Wait a few minutes." };
      if (error.code === "email_not_confirmed") {
        return { email, message: "This email is not confirmed in Supabase yet." };
      }
      return { email, message: "The login service does not answer correctly. Try again in a minute." };
    }
    if (!isAllowedEmail(data.user.email, settings.email)) {
      await auth.signOut({ scope: "local" });
      return refused;
    }
  }
  redirect(safeNextPage(form.get("next")));
}

export async function logOut(): Promise<void> {
  const settings = readLoginSettings();
  if (settings.kind === "on") {
    await (await openAuth(settings)).auth.signOut({ scope: "local" });
    // Also without internet, this browser must forget the login.
    const store = await cookies();
    for (const { name } of store.getAll()) if (/^sb-.+-auth-token/.test(name)) store.delete(name);
  }
  redirect("/login");
}
