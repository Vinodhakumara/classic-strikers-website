import "server-only";

import { connection } from "next/server";
import { sql } from "@/lib/db";

export type SocialPost = { id: string; kind: "reel" | "post"; code: string; caption: string; published: boolean; createdAt: string; hasVideo: boolean };

const LINK = /^https?:\/\/(?:www\.)?instagram\.com\/(?:[A-Za-z0-9._]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]{5,30})/i;

export function parseInstagramLink(value: string): { kind: "reel" | "post"; code: string } | null {
  const match = LINK.exec(value.trim());
  if (!match) return null;
  const type = match[1].toLowerCase();
  return { kind: type === "p" ? "post" : "reel", code: match[2] };
}

export function instagramHandle(value: string): string {
  const cleaned = value.trim().replace(/^https?:\/\/(?:www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(cleaned) ? cleaned : "";
}

type Row = { id: string; kind: "reel" | "post"; code: string; caption: string; published: boolean; created_at: string | Date; has_video: boolean };

function shape(row: Row): SocialPost {
  return { id: row.id, kind: row.kind, code: row.code, caption: row.caption, published: row.published, createdAt: new Date(row.created_at).toISOString(), hasVideo: row.has_video };
}

/** Public reads never throw: if anything goes wrong the Instagram sections simply stay empty. */
export async function getSocialPosts(limit: number, includeHidden = false): Promise<SocialPost[]> {
  await connection();
  try {
    const rows = await sql<Row>(
      `select id, kind, code, caption, published, created_at, exists (select 1 from social_videos v where v.post_id = social_posts.id) as has_video
       from social_posts where ($1 or published) order by created_at desc limit $2`,
      [includeHidden, limit],
    );
    return rows.map(shape);
  } catch {
    return [];
  }
}

export async function getInstagramHandle(): Promise<string> {
  await connection();
  try {
    const rows = await sql<{ value: string }>(`select value from settings where key = 'instagram_handle'`);
    return instagramHandle(rows[0]?.value ?? "");
  } catch {
    return "";
  }
}
