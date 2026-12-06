import "server-only";

import { sql } from "@/lib/db";

export type LiveAuction = {
  id: string;
  name: string;
  blockPlayer: string;
  blockBid: number;
  timerEnd: number;
};

export async function liveAuction(tournamentId: string): Promise<LiveAuction | null> {
  const rows = await sql<{ id: string; name: string; block_player: string; block_bid: number; timer_end: string | number }>(
    `select id, name, coalesce(block_player, '') as block_player, block_bid, timer_end from auctions
     where tournament_id = $1
     order by (id = coalesce((select value from tournament_settings where tournament_id = $1 and key = 'live_auction'), '')) desc, created_at
     limit 1`,
    [tournamentId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    blockPlayer: row.block_player,
    blockBid: Number(row.block_bid),
    timerEnd: Number(row.timer_end),
  };
}

export async function liveAuctionId(tournamentId: string): Promise<string | null> {
  return (await liveAuction(tournamentId))?.id ?? null;
}

export async function setLiveAuction(tournamentId: string, id: string): Promise<void> {
  await sql(
    `insert into tournament_settings (tournament_id, key, value) values ($1, 'live_auction', $2)
     on conflict (tournament_id, key) do update set value = excluded.value`,
    [tournamentId, id],
  );
}
