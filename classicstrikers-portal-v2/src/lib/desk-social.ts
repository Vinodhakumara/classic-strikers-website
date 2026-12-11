import "server-only";

import { randomUUID } from "node:crypto";
import { logAction } from "@/lib/audit";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { photoFile, processMedia } from "@/lib/photo";
import { instagramHandle, parseInstagramLink } from "@/lib/social";

const LIMIT = 60;
const MAX_VIDEO = 50 * 1024 * 1024;

async function readVideo(form: FormData): Promise<{ data: Buffer; mime: string } | "none" | "bad"> {
  const value = form.get("video");
  if (!(value instanceof File) || value.size === 0) return "none";
  if (value.size > MAX_VIDEO) return "bad";
  const data = Buffer.from(await value.arrayBuffer());
  if (data.length > 12 && data.subarray(4, 8).toString("latin1") === "ftyp") {
    if (data.includes("hvc1") || data.includes("hev1")) return "bad";
    return { data, mime: "video/mp4" };
  }
  if (data.length > 4 && data[0] === 0x1a && data[1] === 0x45 && data[2] === 0xdf && data[3] === 0xa3) return { data, mime: "video/webm" };
  return "bad";
}

async function storeVideo(postId: string, video: { data: Buffer; mime: string }) {
  await sql(`insert into social_videos (post_id, mime, data) values ($1, $2, $3) on conflict (post_id) do update set mime = excluded.mime, data = excluded.data`, [postId, video.mime, video.data]);
}

function back(request: Request, notice: string) {
  return redirectTo(request, `/desk?tab=social&notice=${notice}`);
}

export async function socialAction(request: Request, form: FormData) {
  const intent = field(form, "intent");

  if (intent === "handle") {
    const raw = field(form, "handle");
    const handle = instagramHandle(raw);
    if (raw !== "" && handle === "") return back(request, "social_handle");
    await sql(`insert into settings (key, value) values ('instagram_handle', $1) on conflict (key) do update set value = excluded.value`, [handle]);
    await logAction("Instagram account changed", handle || "removed");
    return back(request, "saved");
  }

  if (intent === "remove" || intent === "toggle") {
    const id = field(form, "id");
    if (!idOk(id)) return back(request, "invalid");
    if (intent === "remove") await sql(`delete from social_posts where id = $1`, [id]);
    else await sql(`update social_posts set published = not published where id = $1`, [id]);
    return back(request, "saved");
  }

  if (intent === "caption") {
    const id = field(form, "id");
    const caption = field(form, "caption");
    if (!idOk(id) || caption.length > 200) return back(request, "invalid");
    await sql(`update social_posts set caption = $1 where id = $2`, [caption, id]);
    return back(request, "saved");
  }

  if (intent === "video" || intent === "remove_video") {
    const id = field(form, "id");
    if (!idOk(id)) return back(request, "invalid");
    if (intent === "remove_video") {
      await sql(`delete from social_videos where post_id = $1`, [id]);
      return back(request, "saved");
    }
    const exists = await sql<{ id: string }>(`select id from social_posts where id = $1`, [id]);
    if (!exists[0]) return back(request, "invalid");
    const video = await readVideo(form);
    if (video === "none" || video === "bad") return back(request, "social_video");
    await storeVideo(id, video);
    await logAction("Instagram video added", id);
    return back(request, "saved");
  }

  if (intent !== "add") return back(request, "invalid");
  const link = parseInstagramLink(field(form, "url"));
  const caption = field(form, "caption");
  if (!link) return back(request, "social_url");
  if (caption.length > 200) return back(request, "invalid");
  const count = await sql<{ n: number | string }>(`select count(*)::int as n from social_posts`);
  if (Number(count[0]?.n ?? 0) >= LIMIT) return back(request, "full");
  const file = photoFile(form);
  const processed = file ? await processMedia(file, "gallery") : null;
  if (!processed) return back(request, "photo");
  const video = await readVideo(form);
  if (video === "bad") return back(request, "social_video");
  const postId = randomUUID();
  await sql(`insert into social_posts (id, kind, code, caption, mime, cover) values ($1, $2, $3, $4, $5, $6)`, [
    postId,
    link.kind,
    link.code,
    caption,
    processed.mime,
    processed.data,
  ]);
  if (video !== "none") await storeVideo(postId, video);
  await logAction("Instagram post added", caption || link.code);
  return back(request, "saved");
}
