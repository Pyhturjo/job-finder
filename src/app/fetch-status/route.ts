import { connection } from "next/server";
import { refuseWithoutLogin } from "@/server/auth";
import { getFetchStatus } from "@/server/fetch-run";

export async function GET() {
  await connection();
  const refusal = await refuseWithoutLogin();
  if (refusal) return refusal;
  return Response.json(getFetchStatus(), { headers: { "cache-control": "no-store" } });
}
