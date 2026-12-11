import "server-only";

import { connection } from "next/server";
import { sql } from "@/lib/db";
import { scope } from "@/lib/data";
import { nextCrease, playerLines, scoreOf, type Ball, type InningsScore, type PlayerLine } from "@/lib/scoring";

export type { Ball, InningsScore };

export type LiveMatch = {
  id: string;
  label: string;
  venue: string;
  overs: number;
  maxWickets: number;
  firstTeam: number;
  innings: 1 | 2;
  battingTeam: number;
  scores: { 1: InningsScore; 2: InningsScore };
  target: number | null;
  need: number | null;
  ballsLeft: number | null;
  finished: boolean;
  result: string;
  isLive: boolean;
  status: string;
  desk?: DeskExtras;
};

export type DeskPerson = { id: string; name: string };
export type DeskExtras = {
  squads: { 1: DeskPerson[]; 2: DeskPerson[] };
  crease: { striker: string; partner: string; bowler: string };
  lines: (PlayerLine & { name: string })[];
  suggestion: { id: string; name: string; summary: string } | null;
};

type MatchRow = {
  id: string;
  label: string;
  venue: string;
  live: boolean;
  live_overs: number;
  live_wickets: number;
  live_first_team: number;
  live_innings: number;
  status: string;
  team1_score: string;
  team2_score: string;
  winner_team_id: number | null;
};

export function shape(row: MatchRow, balls: Ball[], names: [string, string]): LiveMatch {
  const first = balls.filter((ball) => ball.innings === 1);
  const second = balls.filter((ball) => ball.innings === 2);
  const s1 = scoreOf(first);
  const s2 = scoreOf(second);
  const innings = (Number(row.live_innings) === 2 ? 2 : 1) as 1 | 2;
  const firstTeam = Number(row.live_first_team);
  const overs = Number(row.live_overs);
  const maxBalls = overs * 6;
  const target = innings === 2 ? s1.runs + 1 : null;
  const need = target != null ? Math.max(0, target - s2.runs) : null;
  const ballsLeft = innings === 2 && maxBalls > 0 ? Math.max(0, maxBalls - s2.legalBalls) : null;
  const maxWickets = Number(row.live_wickets);
  const secondOver = target != null && (s2.runs >= target || s2.wickets >= maxWickets || (maxBalls > 0 && s2.legalBalls >= maxBalls));
  let result = "";
  if (secondOver && target != null) {
    const chaser = names[firstTeam === 1 ? 1 : 0];
    const setter = names[firstTeam === 1 ? 0 : 1];
    result = s2.runs >= target ? `${chaser} won by ${maxWickets - s2.wickets} wickets` : s2.runs === s1.runs ? "Match tied" : `${setter} won by ${s1.runs - s2.runs} runs`;
  }
  return {
    id: row.id,
    label: row.label,
    venue: row.venue,
    overs,
    maxWickets,
    firstTeam,
    innings,
    battingTeam: innings === 1 ? firstTeam : 3 - firstTeam,
    scores: { 1: s1, 2: s2 },
    target,
    need,
    ballsLeft,
    finished: secondOver,
    result,
    isLive: row.live === true,
    status: row.status,
  };
}

async function ballsFor(ids: string[]): Promise<Map<string, Ball[]>> {
  const map = new Map<string, Ball[]>();
  if (ids.length === 0) return map;
  const rows = await sql<{ id: number | string; match_id: string; innings: number; runs: number; extra: string; wicket: boolean; batter_id: string | null; partner_id: string | null; bowler_id: string | null }>(
    `select id, match_id, innings, runs, extra, wicket, batter_id, partner_id, bowler_id from live_balls where match_id = any($1::text[]) order by id`,
    [ids],
  );
  for (const row of rows) {
    const list = map.get(row.match_id) ?? [];
    list.push({ id: Number(row.id), innings: Number(row.innings) === 2 ? 2 : 1, runs: Number(row.runs), extra: row.extra, wicket: row.wicket === true, batter: row.batter_id, partner: row.partner_id, bowler: row.bowler_id });
    map.set(row.match_id, list);
  }
  return map;
}

async function teamNames(tid: string): Promise<[string, string]> {
  const rows = await sql<{ id: number; name: string }>(`select id, name from teams where tournament_id = $1 order by id`, [tid]);
  return [rows.find((row) => Number(row.id) === 1)?.name ?? "Group A", rows.find((row) => Number(row.id) === 2)?.name ?? "Group B"];
}

const COLUMNS = `id, label, live, venue, live_overs, live_wickets, live_first_team, live_innings, status, team1_score, team2_score, winner_team_id`;

/** Public reads never throw: no live data simply means nothing is shown. */
export async function getLiveMatches(tournamentId?: string): Promise<LiveMatch[]> {
  await connection();
  try {
    const tid = await scope(tournamentId);
    const rows = await sql<MatchRow>(`select ${COLUMNS} from matches where tournament_id = $1 and live order by sort, created_at`, [tid]);
    const balls = await ballsFor(rows.map((row) => row.id));
    const names = await teamNames(tid);
    return rows.map((row) => shape(row, balls.get(row.id) ?? [], names));
  } catch {
    return [];
  }
}

export async function getLiveMatch(id: string): Promise<LiveMatch | null> {
  await connection();
  const rows = await sql<MatchRow & { tournament_id: string }>(`select ${COLUMNS}, tournament_id from matches where id = $1`, [id]);
  if (!rows[0]) return null;
  const balls = await ballsFor([id]);
  return shape(rows[0], balls.get(id) ?? [], await teamNames(rows[0].tournament_id));
}

export async function getDeskLive(tournamentId: string): Promise<LiveMatch[]> {
  await connection();
  const rows = await sql<MatchRow>(`select ${COLUMNS} from matches where tournament_id = $1 and (status <> 'completed' or live) order by sort, created_at`, [tournamentId]);
  const balls = await ballsFor(rows.map((row) => row.id));
  const names = await teamNames(tournamentId);
  const people = await sql<{ id: string; full_name: string; team_id: number | null }>(
    `select id, full_name, team_id from registrations where tournament_id = $1 and status = 'sold' and team_id in (1, 2) order by full_name`,
    [tournamentId],
  );
  const squads = {
    1: people.filter((row) => Number(row.team_id) === 1).map((row) => ({ id: row.id, name: row.full_name })),
    2: people.filter((row) => Number(row.team_id) === 2).map((row) => ({ id: row.id, name: row.full_name })),
  };
  const nameOf = new Map(people.map((row) => [row.id, row.full_name]));
  return rows.map((row) => {
    const all = balls.get(row.id) ?? [];
    const match = shape(row, all, names);
    const current = all.filter((ball) => ball.innings === match.innings);
    const lines = playerLines(all).map((line) => ({ ...line, name: nameOf.get(line.id) ?? "Player" }));
    const best = [...lines].sort((a, b) => b.runs + 25 * b.wickets - (a.runs + 25 * a.wickets))[0];
    match.desk = {
      squads,
      crease: nextCrease(current),
      lines,
      suggestion: best && best.runs + best.wickets > 0 ? { id: best.id, name: best.name, summary: `${best.runs} runs${best.wickets ? `, ${best.wickets} ${best.wickets === 1 ? "wicket" : "wickets"}` : ""}` } : null,
    };
    return match;
  });
}

export async function getLiveBalls(id: string): Promise<Ball[]> {
  return (await ballsFor([id])).get(id) ?? [];
}
