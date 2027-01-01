import type { Metadata } from "next";
import Link from "next/link";
import { OnlineForm } from "@/components/online-form";
import { PageFrame } from "@/components/page-frame";
import { cardStyle, linkStyle } from "@/components/styles";
import { findOpenTables, isCopyWaiting } from "@/server/copy-data";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Online database" };

export default async function OnlinePage() {
  const db = await getPageDb();
  const isOnline = Boolean(process.env.DATABASE_URL);
  const canCopy = await isCopyWaiting(db);
  const open = isOnline ? await findOpenTables(db) : [];

  return (
    <PageFrame title="Online database" intro="Where the app keeps your jobs, notes, settings and CV.">
      <div className={`max-w-3xl ${cardStyle}`}>
        {isOnline ? (
          <>
            <p className="font-medium">The app is connected to your online database.</p>
            <p className="mt-1">
              {open.length === 0
                ? "Every table is protected from outside."
                : `These tables are not protected: ${open.join(", ")}.`}
            </p>
            {canCopy && (
              <p className="mt-1">
                It is still empty. Copy the data from this computer now. The copy here stays as a
                backup.
              </p>
            )}
            <OnlineForm canCopy={canCopy} />
          </>
        ) : (
          <p>
            The app uses the database on this computer. To use an online one, fill in{" "}
            <code>DATABASE_URL</code> and <code>DATABASE_PASSWORD</code> in the file{" "}
            <code>.env.local</code> and start the app again.
          </p>
        )}
      </div>
      <p className="mt-4">
        <Link href="/settings" className={linkStyle}>
          Back to Settings
        </Link>
      </p>
    </PageFrame>
  );
}
