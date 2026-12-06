import { isDesk } from "@/lib/auth";
import { logAction } from "@/lib/audit";
import { sql } from "@/lib/db";

const TABLES: [string, string][] = [
  ["tournaments", `select * from tournaments order by created_at`],
  ["tournament_settings", `select * from tournament_settings order by tournament_id, key`],
  ["settings", `select key, value from settings where key <> 'admin_password_hash' order by key`],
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
  ["media", `select id, kind, title, link, mime, sort, published, created_at from media order by created_at`],
];

export async function GET() {
  if (!(await isDesk())) return new Response("Sign in to the club desk first.", { status: 403 });
  const backup: Record<string, unknown> = { exportedAt: new Date().toISOString(), note: "Photos and images are not included. Passwords are not included." };
  for (const [name, query] of TABLES) backup[name] = await sql(query);
  await logAction("Downloaded a backup");
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="classic-strikers-backup-${day}.json"`,
      "cache-control": "no-store",
    },
  });
}
