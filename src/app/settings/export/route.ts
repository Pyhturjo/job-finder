import { getDb } from "@/db/client";
import { exportData } from "@/server/my-data";

export async function GET() {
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
