import { getDb } from "@/db/client";
import { refuseWithoutLogin } from "@/server/auth";
import { exportData } from "@/server/my-data";

export async function GET() {
  const refusal = await refuseWithoutLogin();
  if (refusal) return refusal;
  const data = await exportData(await getDb());
  const day = data.exportedAt.toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="job-finder-${day}.json"`,
      "cache-control": "no-store",
    },
  });
}
