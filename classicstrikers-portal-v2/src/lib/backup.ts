import "server-only";

import { sql } from "@/lib/db";

const TABLES: [string, string][] = [
  ["tournaments", `select * from tournaments order by created_at`],
  ["tournament_settings", `select * from tournament_settings order by tournament_id, key`],
  ["settings", `select key, value from settings where key not in ('admin_password_hash', 'scorer_password_hash', 'vapid_private') order by key`],
  ["teams", `select * from teams order by id`],
  ["blocks", `select * from blocks order by sort`],
  ["pages", `select * from pages order by sort`],
  ["updates", `select * from updates order by created_at`],
  ["registrations", `select * from registrations order by created_at`],
  ["matches", `select * from matches order by sort, created_at`],
  ["match_stats", `select * from match_stats`],
  ["auctions", `select * from auctions order by created_at`],
  ["csp_entries", `select * from csp_entries order by id`],
  ["auction_groups", `select * from auction_groups order by tournament_id, sort`],
  ["auction_bids", `select * from auction_bids order by id`],
  ["audit_log", `select id, at, action, detail from audit_log order by id`],
  ["polls", `select * from polls order by created_at`],
  ["poll_votes", `select poll_id, choice, created_at from poll_votes order by created_at`],
  ["live_balls", `select * from live_balls order by id`],
  ["social_posts", `select id, kind, code, caption, published, created_at from social_posts order by created_at`],
  ["media", `select id, kind, title, link, mime, sort, published, created_at from media order by created_at`],
];

export async function buildBackup(): Promise<Record<string, unknown>> {
  const backup: Record<string, unknown> = { exportedAt: new Date().toISOString(), note: "Photos and images are not included. Passwords are not included." };
  for (const [name, query] of TABLES) backup[name] = await sql(query);
  return backup;
}
