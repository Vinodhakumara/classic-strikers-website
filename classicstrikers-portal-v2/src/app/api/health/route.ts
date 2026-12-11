import { connection } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  await connection();
  try {
    await sql(`select 1`);
    return Response.json({ ok: true, time: new Date().toISOString() }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
