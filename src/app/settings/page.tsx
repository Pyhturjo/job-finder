import type { Metadata } from "next";
import Link from "next/link";
import { logOut } from "@/app/login/actions";
import { DeleteDataForm } from "@/components/delete-data-form";
import { PageFrame } from "@/components/page-frame";
import { SettingsForm } from "@/components/settings-form";
import { cardStyle, linkStyle, quietButtonStyle } from "@/components/styles";
import { readLoginSettings } from "@/lib/login";
import { getProfile } from "@/server/profile";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const profile = await getProfile(await getPageDb());

  return (
    <PageFrame
      title="Settings"
      intro="Tell the app what you look for. It uses this for the match score and the filter “Only jobs that fit my settings”."
    >
      <div className={`max-w-3xl ${cardStyle}`}>
        <SettingsForm profile={profile} />
      </div>

      <section aria-labelledby="data" className={`mt-5 max-w-3xl ${cardStyle}`}>
        <h2 id="data" className="text-lg font-semibold">
          My data
        </h2>
        <p className="mt-2">
          <a href="/settings/export" download className={linkStyle}>
            Export my data
          </a>{" "}
          as a file with all jobs, notes, settings and your CV.
        </p>
        <p className="mt-2">
          <Link href="/settings/online" className={linkStyle}>
            Online database
          </Link>{" "}
          for using the app away from this computer.
        </p>
        {readLoginSettings().kind === "on" && (
          <form action={logOut} className="mt-4">
            <button type="submit" className={quietButtonStyle}>
              Log out
            </button>
          </form>
        )}
        <details className="mt-4">
          <summary className="w-fit cursor-pointer font-medium">Delete everything</summary>
          <p className="mt-2">
            This removes all jobs, notes, history, companies, settings and your CV. You can&apos;t undo
            it, so export your data first.
          </p>
          <DeleteDataForm />
        </details>
      </section>
    </PageFrame>
  );
}
