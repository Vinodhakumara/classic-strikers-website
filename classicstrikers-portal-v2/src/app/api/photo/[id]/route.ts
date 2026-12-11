import { isDesk } from "@/lib/auth";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!idOk(id)) return new Response(null, { status: 404 });
  const desk = await isDesk();
  const rows = await sql<{ data: Uint8Array; mime: string; roster_public: string | null; on_block: string | null; just_called: boolean; status: string; photo_hidden: boolean }>(
    `select p.data, p.mime, r.status, r.photo_hidden,
       (select value from tournament_settings where tournament_id = r.tournament_id and key = 'roster_public') as roster_public,
       (select a.block_player from auctions a where a.tournament_id = r.tournament_id
         order by (a.id = coalesce((select value from tournament_settings where tournament_id = r.tournament_id and key = 'live_auction'), '')) desc, a.created_at
         limit 1) as on_block,
       exists (select 1 from auction_bids b where b.registration_id = r.id and b.kind in ('sold', 'unsold')
         and b.at > now() - interval '2 minutes') as just_called
     from player_photos p join registrations r on r.id = p.registration_id
     where p.registration_id = $1`,
    [id],
  );
  const row = rows[0];
  if (!row) return new Response(null, { status: 404 });
  const visible = !row.photo_hidden && ((row.roster_public === "true" && row.status !== "withdrawn") || row.on_block === id || row.just_called);
  if (!visible && !desk) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: {
      "content-type": row.mime,
      "x-content-type-options": "nosniff",
      "cache-control": visible && !desk ? "public, max-age=3600" : "private, no-store",
    },
  });
}
