import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { LoginForm } from "@/components/login-form";
import { PageFrame } from "@/components/page-frame";
import { cardStyle } from "@/components/styles";
import { readLoginSettings, safeNextPage } from "@/lib/login";
import { isLoggedIn } from "@/server/auth";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  await connection();
  const next = safeNextPage((await searchParams).next);
  if (await isLoggedIn()) redirect(next);
  const settings = readLoginSettings();

  return (
    <PageFrame title="Log in">
      <div className={`max-w-md ${cardStyle}`}>
        {settings.kind === "incomplete" ? (
          <p role="alert">
            The login is not set up yet. These settings are missing or wrong: {settings.missing.join(", ")}.
          </p>
        ) : (
          <LoginForm next={next} />
        )}
      </div>
    </PageFrame>
  );
}
