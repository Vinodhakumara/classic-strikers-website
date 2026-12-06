import "server-only";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";

export const MANAGE_COOKIE = "desk_tournament";
export const TOURNAMENT_LIMIT = 30;

export async function liveTournamentId(): Promise<string> {
  const rows = await sql<{ id: string }>(
    `select id from tournaments
     order by (id = coalesce((select value from settings where key = 'live_tournament'), '')) desc, created_at
     limit 1`,
  );
  return rows[0]?.id ?? "";
}

export async function managedTournamentId(): Promise<string> {
  const saved = (await cookies()).get(MANAGE_COOKIE)?.value ?? "";
  if (/^[a-zA-Z0-9-]{1,40}$/.test(saved)) {
    const rows = await sql<{ id: string }>(`select id from tournaments where id = $1`, [saved]);
    if (rows[0]) return rows[0].id;
  }
  return liveTournamentId();
}

export async function setLiveTournament(id: string): Promise<void> {
  await sql(
    `insert into settings (key, value) values ('live_tournament', $1)
     on conflict (key) do update set value = excluded.value`,
    [id],
  );
}

export async function tournamentSetting(tournamentId: string, key: string): Promise<string> {
  const rows = await sql<{ value: string }>(`select value from tournament_settings where tournament_id = $1 and key = $2`, [tournamentId, key]);
  return rows[0]?.value ?? "";
}

export async function saveTournamentSetting(tournamentId: string, key: string, value: string): Promise<void> {
  await sql(
    `insert into tournament_settings (tournament_id, key, value) values ($1, $2, $3)
     on conflict (tournament_id, key) do update set value = excluded.value`,
    [tournamentId, key, value],
  );
}

export async function tournamentOf(registrationId: string): Promise<string> {
  const rows = await sql<{ tournament_id: string }>(`select tournament_id from registrations where id = $1`, [registrationId]);
  return rows[0]?.tournament_id ?? "";
}

export async function createTournament(name: string, copyFrom: string | null): Promise<string> {
  const id = randomUUID();
  await sql(`insert into tournaments (id, name) values ($1, $2)`, [id, name]);
  await sql(`insert into teams (tournament_id, id, name, short_name) values ($1, 1, 'Group A', 'A'), ($1, 2, 'Group B', 'B')`, [id]);
  const auctionId = randomUUID();
  await sql(`insert into auctions (id, name, tournament_id) values ($1, 'Auction 1', $2)`, [auctionId, id]);
  await saveTournamentSetting(id, "live_auction", auctionId);
  await saveTournamentSetting(id, "registration_open", "true");
  await saveTournamentSetting(id, "roster_public", "true");
  const groupNames = copyFrom
    ? await sql<{ name: string }>(`select name from auction_groups where tournament_id = $1 order by sort, created_at`, [copyFrom])
    : [];
  const names = groupNames.length > 0 ? groupNames.map((row) => row.name) : ["Group A", "Group B", "Group C", "Group D"];
  for (const [index, name] of names.entries()) {
    await sql(`insert into auction_groups (id, tournament_id, name, sort) values ($1, $2, $3, $4)`, [randomUUID(), id, name, index + 1]);
  }
  if (copyFrom) {
    await sql(
      `insert into tournament_settings (tournament_id, key, value)
       select $1, key, value from tournament_settings
       where tournament_id = $2 and key not in ('live_auction', 'registration_deadline', 'auction_date')
       on conflict (tournament_id, key) do update set value = excluded.value`,
      [id, copyFrom],
    );
    await sql(
      `update teams t set name = s.name, short_name = s.short_name, note = s.note
       from teams s where s.tournament_id = $2 and s.id = t.id and t.tournament_id = $1`,
      [id, copyFrom],
    );
    await sql(
      `insert into blocks (tournament_id, slot, title, body, sort)
       select $1, slot, title, body, sort from blocks where tournament_id = $2`,
      [id, copyFrom],
    );
  }
  return id;
}
