import type { CvLine } from "./line";
import { textToLines } from "./line";
import { readDocx } from "./read-docx";
import { readPdf } from "./read-pdf";

// A problem with the file that you can solve, in words for the page.
export class CvFileError extends Error {}

// Looks at the first bytes of the file, because a name can be wrong.
export async function readCvFile(name: string, file: Uint8Array): Promise<CvLine[]> {
  const start = Buffer.from(file.subarray(0, 1024)).toString("latin1");
  if (start.startsWith("\xD0\xCF\x11\xE0")) {
    throw new CvFileError(
      "This is the old Word format (.doc). Open it in Word, choose “Save as”, pick .docx or PDF, and try again.",
    );
  }
  let lines: CvLine[];
  try {
    if (start.includes("%PDF-")) lines = await readPdf(file);
    else if (start.startsWith("PK")) lines = readDocx(file);
    else if (/\.(?:txt|md)$/i.test(name)) lines = textToLines(new TextDecoder().decode(file));
    else throw new CvFileError("Choose a PDF, a Word file (.docx) or a text file (.txt).");
  } catch (error) {
    if (error instanceof CvFileError) throw error;
    if (error instanceof Error && error.name === "PasswordException") {
      throw new CvFileError("This PDF has a password. Save a copy without one and try again.");
    }
    throw new CvFileError("This file could not be read. Save your CV as a new PDF and try again.");
  }
  if (lines.map((line) => line.text).join("").length < 50) {
    throw new CvFileError(
      "No text was found. The file may be a picture of your CV. Save it from Word or Google Docs as a PDF and try again.",
    );
  }
  return lines;
}
