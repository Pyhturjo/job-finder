import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
import { PageFrame } from "@/components/page-frame";
import { cardStyle, linkStyle } from "@/components/styles";
import { getProfile } from "@/server/profile";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Name and contact details" };

export default async function ContactPage() {
  const profile = await getProfile(await getPageDb());
  return (
    <PageFrame
      title="Name and contact details"
      intro="This goes at the top of your CV and your cover letter. It is saved only in your own database."
    >
      <div className={`max-w-3xl ${cardStyle}`}>
        <ContactForm profile={profile} />
      </div>
      <p className="mt-4">
        <Link href="/cv" className={linkStyle}>
          Back to My CV
        </Link>
        {" · "}
        <Link href="/settings" className={linkStyle}>
          Change my hours a week in Settings
        </Link>
      </p>
    </PageFrame>
  );
}
