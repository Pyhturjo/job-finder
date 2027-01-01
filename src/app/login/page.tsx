import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { Logo } from "@/components/logo";
import { cardStyle } from "@/components/styles";
import { readLoginSettings, safeNextPage } from "@/lib/login";
import { isLoggedIn } from "@/server/auth";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = safeNextPage((await searchParams).next);
  if (await isLoggedIn()) redirect(next);
  const settings = readLoginSettings();

  return (
    // The phone leaves room for a menu at the bottom. Here is no menu, so the page takes it back.
    <main className="-mb-16 grid min-h-dvh place-items-center px-4 py-8 md:mb-0">
      <div className="w-full max-w-sm">
        <p className="mb-5 flex items-center justify-center gap-2.5 text-2xl font-bold">
          <Logo className="size-10" />
          Job Finder
        </p>
        <div className={cardStyle}>
          <h1 className="mb-4 text-xl font-semibold">Log in</h1>
          {settings.kind === "incomplete" ? (
            <p role="alert">
              The login is not set up yet. These settings are missing or wrong:{" "}
              {settings.missing.join(", ")}.
            </p>
          ) : (
            <LoginForm next={next} />
          )}
        </div>
      </div>
    </main>
  );
}
