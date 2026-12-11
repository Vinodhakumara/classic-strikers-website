import { isDesk } from "@/lib/auth";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!idOk(id)) return new Response(null, { status: 404 });
  const info = await sql<{ mime: string; size: number | string; published: boolean }>(
    `select v.mime, length(v.data) as size, p.published from social_videos v join social_posts p on p.id = v.post_id where v.post_id = $1`,
    [id],
  );
  const row = info[0];
  if (!row) return new Response(null, { status: 404 });
  if (!row.published && !(await isDesk())) return new Response(null, { status: 404 });

  const size = Number(row.size);
  const headers: Record<string, string> = {
    "content-type": row.mime,
    "accept-ranges": "bytes",
    "x-content-type-options": "nosniff",
    "cache-control": row.published ? "public, max-age=3600" : "private, no-store",
  };

  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  let start = 0;
  let end = size - 1;
  if (range && (range[1] !== "" || range[2] !== "")) {
    if (range[1] === "") {
      start = Math.max(0, size - Number(range[2]));
    } else {
      start = Number(range[1]);
      if (range[2] !== "") end = Math.min(end, Number(range[2]));
    }
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  }
  // Serve at most 2 MB per request so a long reel never loads into memory in one piece.
  end = Math.min(end, start + 2 * 1024 * 1024 - 1);

  const part = await sql<{ chunk: Uint8Array }>(`select substring(data from $2::int for $3::int) as chunk from social_videos where post_id = $1`, [id, start + 1, end - start + 1]);
  const body = new Uint8Array(part[0]?.chunk ?? new Uint8Array());
  if (range) {
    headers["content-range"] = `bytes ${start}-${start + body.length - 1}/${size}`;
    headers["content-length"] = String(body.length);
    return new Response(body, { status: 206, headers });
  }
  headers["content-length"] = String(body.length);
  if (body.length === size) return new Response(body, { status: 200, headers });
  headers["content-range"] = `bytes ${start}-${start + body.length - 1}/${size}`;
  return new Response(body, { status: 206, headers });
}
