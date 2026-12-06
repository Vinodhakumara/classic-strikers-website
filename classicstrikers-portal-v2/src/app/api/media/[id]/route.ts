import { isDesk } from "@/lib/auth";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!idOk(id)) return new Response(null, { status: 404 });
  const rows = await sql<{ data: Uint8Array; mime: string; published: boolean }>(
    `select data, mime, published from media where id = $1`,
    [id],
  );
  const row = rows[0];
  if (!row) return new Response(null, { status: 404 });
  const desk = row.published ? false : await isDesk();
  if (!row.published && !desk) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: {
      "content-type": row.mime,
      "x-content-type-options": "nosniff",
      "cache-control": row.published ? "public, max-age=86400, immutable" : "private, no-store",
    },
  });
}
