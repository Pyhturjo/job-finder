import { getDb } from "@/db/client";
import { cvWords } from "@/lib/documents/words";
import { refuseWithoutLogin } from "@/server/auth";
import { renderCv } from "@/server/cv-pdf";
import { getCvVersion } from "@/server/documents";
import { getProfile } from "@/server/profile";

// Shows the saved CV for this job as a PDF.
export async function GET(request: Request, { params }: RouteContext<"/jobs/[id]/cv/pdf">) {
  const refusal = await refuseWithoutLogin();
  if (refusal) return refusal;
  const { id } = await params;
  const language = new URL(request.url).searchParams.get("language") === "de" ? "de" : "en";
  const db = await getDb();
  const version =
    /^\d{1,10}$/.test(id) && Number(id) <= 2_147_483_647
      ? await getCvVersion(db, Number(id), language)
      : null;
  if (!version) return new Response("This CV is not saved yet.", { status: 404 });

  const person = await getProfile(db);
  const pdf = await renderCv({ content: version.content, person, language });
  const name = `${cvWords[language].file} ${person.fullName ?? ""}`.trim().replace(/[^\p{L}\p{N}]+/gu, "-");
  return new Response(pdf, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="CV.pdf"; filename*=UTF-8''${encodeURIComponent(name)}.pdf`,
      "cache-control": "no-store",
    },
  });
}
