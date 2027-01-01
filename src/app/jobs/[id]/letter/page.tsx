import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LanguageTabs } from "@/components/language-tabs";
import { LetterForm } from "@/components/letter-form";
import { PageFrame } from "@/components/page-frame";
import { buttonStyle, cardStyle, linkStyle } from "@/components/styles";
import { getLetterPage } from "@/server/documents";
import { loadJob } from "@/server/job-page";
import { getPageDb } from "@/server/request-db";

export const metadata: Metadata = { title: "Cover letter" };

export default async function LetterPage({ params, searchParams }: PageProps<"/jobs/[id]/letter">) {
  const { id } = await params;
  const found = await loadJob(id);
  if (!found) notFound();
  const { job } = found;
  const asked = (await searchParams).language;
  const language = asked === "de" || asked === "en" ? asked : (job.language ?? "en");
  const letter = await getLetterPage(await getPageDb(), job, language);

  return (
    <PageFrame
      title="Cover letter"
      intro={
        <>
          For{" "}
          <Link href={`/jobs/${job.id}`} className={linkStyle}>
            {job.title}
          </Link>{" "}
          at {job.companyName}.
        </>
      }
    >
      <LanguageTabs path={`/jobs/${job.id}/letter`} current={language} />
      {letter.isCvEmpty ? (
        <div className={cardStyle}>
          <p className="mb-4">My CV is still empty, and the letter uses its facts.</p>
          <Link href="/cv" className={buttonStyle}>
            Fill in My CV
          </Link>
        </div>
      ) : (
        <>
          {language === "de" && !letter.hasGermanTexts && (
            <p className="mb-4 max-w-2xl">
              <Link href={`/jobs/${job.id}/cv?language=de`} className={linkStyle}>
                Make your German CV first
              </Link>
              , then the draft uses your German texts too.
            </p>
          )}
          <LetterForm
            key={language}
            jobId={job.id}
            language={language}
            draft={letter.draft}
            saved={letter.saved}
            known={letter.known}
          />
        </>
      )}
    </PageFrame>
  );
}
