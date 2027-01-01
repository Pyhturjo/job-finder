import { getDb } from "@/db/client";
import { refuseWithoutLogin } from "@/server/auth";
import { exportData } from "@/server/my-data";

const PIECE = 64 * 1024;

export async function GET() {
  const refusal = await refuseWithoutLogin();
  if (refusal) return refusal;
  const data = await exportData(await getDb());
  const day = data.exportedAt.toISOString().slice(0, 10);
  const file = new TextEncoder().encode(JSON.stringify(data, null, 2));
  // In small pieces: Vercel refuses an answer of more than 4.5 MB in one piece.
  const pieces = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let at = 0; at < file.length; at += PIECE) controller.enqueue(file.subarray(at, at + PIECE));
      controller.close();
    },
  });
  return new Response(pieces, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="job-finder-${day}.json"`,
      "cache-control": "no-store",
    },
  });
}
