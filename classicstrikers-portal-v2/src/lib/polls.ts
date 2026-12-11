import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";
import { sql } from "@/lib/db";
import { scope } from "@/lib/data";

export const VOTER_COOKIE = "cs_voter";

export type Poll = {
  id: string;
  question: string;
  options: string[];
  open: boolean;
  votes: number[];
  total: number;
  mine: number | null;
};

type Row = { id: string; question: string; options: unknown; open: boolean };

export async function getPolls(tournamentId?: string, includeClosed = true): Promise<Poll[]> {
  await connection();
  const rows = await sql<Row>(
    `select id, question, options, open from polls where tournament_id = $1 and ($2 or open) order by open desc, created_at desc`,
    [await scope(tournamentId), includeClosed],
  );
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const counts = await sql<{ poll_id: string; choice: number; votes: number | string }>(
    `select poll_id, choice, count(*)::int as votes from poll_votes where poll_id = any($1::text[]) group by poll_id, choice`,
    [ids],
  );
  const voter = (await cookies()).get(VOTER_COOKIE)?.value ?? "";
  const mine = voter
    ? await sql<{ poll_id: string; choice: number }>(`select poll_id, choice from poll_votes where voter = $1 and poll_id = any($2::text[])`, [voter, ids])
    : [];
  return rows.map((row) => {
    const options = Array.isArray(row.options) ? (row.options as string[]) : [];
    const votes = options.map((_, index) => Number(counts.find((count) => count.poll_id === row.id && count.choice === index)?.votes ?? 0));
    const choice = mine.find((item) => item.poll_id === row.id)?.choice;
    return { id: row.id, question: row.question, options, open: row.open, votes, total: votes.reduce((sum, value) => sum + value, 0), mine: choice ?? null };
  });
}
