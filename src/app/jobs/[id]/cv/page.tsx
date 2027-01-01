import { isDeepStrictEqual } from "node:util";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CvTailor } from "@/components/cv-tailor";
import { LanguageTabs } from "@/components/language-tabs";
import { PageFrame } from "@/components/page-frame";
import { buttonStyle, cardStyle, linkStyle } from "@/components/styles";
import { makeCv, suggestChanges } from "@/lib/tailor";
import { getCvVersion, getGermanTexts, listCvItems } from "@/server/documents";
import { loadJob } from "@/server/job-page";
import { getProfile } from "@/server/profile";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Tailor my CV" };

export default async function TailorPage({ params, searchParams }: PageProps<"/jobs/[id]/cv">) {
  const { id } = await params;
  const saved = await loadJob(id);
  if (!saved) notFound();
  const { job } = saved;
  const asked = (await searchParams).language;
  const language = asked === "de" || asked === "en" ? asked : (job.language ?? "en");

  const db = await getPageDb();
  const [items, version, profile, germanTexts] = await Promise.all([
    listCvItems(db),
    getCvVersion(db, job.id, language),
    getProfile(db),
    language === "de" ? getGermanTexts(db) : {},
  ]);
  const { skills, niceSkills, descriptionText, title } = job;
  const jobForCv = { skills, niceSkills, descriptionText, title };
  const choices = version?.changes ?? { accepted: [], hidden: [], texts: germanTexts };
  const isOld =
    version !== null &&
    !isDeepStrictEqual(makeCv(items, suggestChanges(items, jobForCv), choices), version.content);

  return (
    <PageFrame
      title="Tailor my CV"
      intro={
        <>
          For{" "}
          <Link href={`/jobs/${job.id}`} className={linkStyle}>
            {job.title}
          </Link>{" "}
          at {job.companyName}. My CV itself stays as it is.
        </>
      }
    >
      <LanguageTabs path={`/jobs/${job.id}/cv`} current={language} />
      {items.length === 0 ? (
        <div className={cardStyle}>
          <p className="mb-4">My CV is still empty, so there is nothing to choose from.</p>
          <Link href="/cv" className={buttonStyle}>
            Fill in My CV
          </Link>
        </div>
      ) : (
        <CvTailor
          key={language}
          jobId={job.id}
          job={jobForCv}
          items={items}
          language={language}
          start={choices}
          saved={version && { pages: version.pages, isOld }}
          month={new Date().toISOString().slice(0, 7)}
          hasName={Boolean(profile.fullName)}
        />
      )}
    </PageFrame>
  );
}
