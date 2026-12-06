import "server-only";

import { sql } from "@/lib/db";

export type PlayerState = {
  type: "player_state";
  id: string;
  team_id: number | null;
  auction_price: number | null;
  status: string;
  auction_id?: string | null;
};

export async function logAction(action: string, detail = "", undo: PlayerState | null = null): Promise<void> {
  await sql(`insert into audit_log (action, detail, undo) values ($1, $2, $3)`, [
    action,
    detail.slice(0, 300),
    undo ? JSON.stringify(undo) : null,
  ]);
}

export async function playerInfo(id: string): Promise<{ name: string; state: PlayerState } | null> {
  const rows = await sql<{ full_name: string; team_id: number | null; auction_price: number | null; status: string; auction_id: string | null }>(
    `select full_name, team_id, auction_price, status, auction_id from registrations where id = $1`,
    [id],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    name: row.full_name,
    state: {
      type: "player_state",
      id,
      team_id: row.team_id == null ? null : Number(row.team_id),
      auction_price: row.auction_price == null ? null : Number(row.auction_price),
      status: row.status,
      auction_id: row.auction_id,
    },
  };
}

export async function restoreState(state: PlayerState): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `update registrations set team_id = $1, auction_price = $2, status = $3,
       auction_id = case when $5 then $6 else auction_id end where id = $4 returning id`,
    [state.team_id, state.auction_price, state.status, state.id, "auction_id" in state, state.auction_id ?? null],
  );
  return rows.length > 0;
}
