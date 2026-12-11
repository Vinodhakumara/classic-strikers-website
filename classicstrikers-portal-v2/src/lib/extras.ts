import "server-only";

import { connection } from "next/server";
import { sql } from "@/lib/db";
import { scope } from "@/lib/data";

export type CheckInPerson = { id: string; name: string; phone: string; team: number | null; checkedIn: boolean };

export async function getCheckIn(tournamentId?: string): Promise<CheckInPerson[]> {
  await connection();
  const rows = await sql<{ id: string; full_name: string; phone: string; team_id: number | null; checked_in: boolean }>(
    `select id, full_name, phone, team_id, checked_in from registrations
     where tournament_id = $1 and status in ('registered', 'sold') order by full_name`,
    [await scope(tournamentId)],
  );
  return rows.map((row) => ({ id: row.id, name: row.full_name, phone: row.phone, team: row.team_id == null ? null : Number(row.team_id), checkedIn: row.checked_in === true }));
}

export type Views = { days: { day: string; hits: number }[]; pages: { path: string; hits: number }[]; total: number };

export async function getViews(): Promise<Views> {
  await connection();
  const [days, pages, total] = await Promise.all([
    sql<{ day: string | Date; hits: number | string }>(`select day, sum(hits)::int as hits from page_views where day > current_date - 14 group by day order by day desc`),
    sql<{ path: string; hits: number | string }>(`select path, sum(hits)::int as hits from page_views where day > current_date - 30 group by path order by sum(hits) desc limit 12`),
    sql<{ hits: number | string | null }>(`select sum(hits)::int as hits from page_views`),
  ]);
  return {
    days: days.map((row) => ({ day: new Date(row.day).toISOString().slice(0, 10), hits: Number(row.hits) })),
    pages: pages.map((row) => ({ path: row.path, hits: Number(row.hits) })),
    total: Number(total[0]?.hits ?? 0),
  };
}
