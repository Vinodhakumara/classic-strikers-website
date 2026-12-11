import "server-only";

import { logAction } from "@/lib/audit";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { getLiveMatch, getLiveBalls, type LiveMatch } from "@/lib/live";
import { notifyAll } from "@/lib/push";
import { playerLines } from "@/lib/scoring";
import { managedTournamentId } from "@/lib/tournaments";

function back(request: Request, notice: string) {
  return redirectTo(request, `/desk?tab=live&notice=${notice}`);
}

function inningsOver(match: LiveMatch, innings: 1 | 2): boolean {
  const score = match.scores[innings];
  const maxBalls = match.overs * 6;
  if (score.wickets >= match.maxWickets) return true;
  if (maxBalls > 0 && score.legalBalls >= maxBalls) return true;
  return innings === 2 && match.target != null && score.runs >= match.target;
}

function scoreText(match: LiveMatch, team: number): string {
  const innings = match.firstTeam === team ? 1 : 2;
  const score = match.scores[innings];
  return `${score.runs}/${score.wickets} (${score.overs})`;
}

export async function liveAction(request: Request, form: FormData) {
  const intent = field(form, "intent");
  const id = field(form, "match_id");
  if (!idOk(id)) return back(request, "invalid");
  const tid = await managedTournamentId();
  const owner = await sql<{ tournament_id: string; status: string }>(`select tournament_id, status from matches where id = $1`, [id]);
  if (!owner[0] || owner[0].tournament_id !== tid) return back(request, "invalid");

  if (intent === "start") {
    const overs = Number(field(form, "overs"));
    const wickets = Number(field(form, "wickets") || "10");
    const first = Number(field(form, "first_team"));
    if (!Number.isInteger(overs) || overs < 1 || overs > 50 || !Number.isInteger(wickets) || wickets < 1 || wickets > 11 || (first !== 1 && first !== 2)) return back(request, "invalid");
    await sql(`delete from live_balls where match_id = $1`, [id]);
    await sql(`update matches set live = true, live_overs = $2, live_wickets = $3, live_first_team = $4, live_innings = 1, status = 'upcoming' where id = $1`, [id, overs, wickets, first]);
    await logAction("Live scoring started", id);
    const label = await sql<{ label: string }>(`select label from matches where id = $1`, [id]);
    void notifyAll("Match is live", label[0]?.label ?? "Follow the score", "/live").catch(() => undefined);
    return back(request, "saved");
  }

  const match = await getLiveMatch(id);
  if (!match) return back(request, "invalid");

  if (intent === "ball") {
    if (!match.isLive) return back(request, "invalid");
    const runs = Number(field(form, "runs"));
    const extra = field(form, "extra");
    if (!Number.isInteger(runs) || runs < 0 || runs > 6 || !["", "wd", "nb", "b", "lb"].includes(extra)) return back(request, "invalid");
    if (inningsOver(match, match.innings)) return back(request, "live_over");
    const wicket = form.get("wicket") === "on" && extra !== "wd";
    const named = [field(form, "batter_id"), field(form, "partner_id"), field(form, "bowler_id")];
    const known = named.filter((value) => idOk(value));
    const valid = known.length === 0 ? [] : (await sql<{ id: string }>(`select id from registrations where id = any($1::text[]) and tournament_id = $2`, [known, owner[0].tournament_id])).map((row) => row.id);
    const [batter, partner, bowler] = named.map((value) => (valid.includes(value) ? value : null));
    await sql(`insert into live_balls (match_id, innings, runs, extra, wicket, batter_id, partner_id, bowler_id) values ($1, $2, $3, $4, $5, $6, $7, $8)`, [id, match.innings, runs, extra, wicket, batter, partner, bowler]);
    return back(request, "saved");
  }

  if (intent === "undo") {
    await sql(`delete from live_balls where id = (select id from live_balls where match_id = $1 and innings = $2 order by id desc limit 1)`, [id, match.innings]);
    return back(request, "saved");
  }

  if (intent === "next_innings") {
    if (match.innings !== 1) return back(request, "invalid");
    await sql(`update matches set live_innings = 2 where id = $1`, [id]);
    return back(request, "saved");
  }

  if (intent === "back_innings") {
    await sql(`update matches set live_innings = 1 where id = $1`, [id]);
    return back(request, "saved");
  }

  if (intent === "stop") {
    await sql(`update matches set live = false where id = $1`, [id]);
    return back(request, "saved");
  }

  if (intent === "motm") {
    const player = field(form, "player_id");
    if (!idOk(player)) return back(request, "invalid");
    await sql(`update matches set motm_id = $2 where id = $1 and exists (select 1 from registrations where id = $2 and tournament_id = $3)`, [id, player, owner[0].tournament_id]);
    return back(request, "saved");
  }

  if (intent === "finish") {
    const s1 = match.scores[1];
    const s2 = match.scores[2];
    const chaser = match.firstTeam === 1 ? 2 : 1;
    let winner: number | null = null;
    if (match.target != null && s2.runs >= match.target) winner = chaser;
    else if (s1.runs > s2.runs) winner = match.firstTeam;
    else if (s2.runs > s1.runs) winner = chaser;
    await sql(
      `update matches set status = 'completed', live = false, team1_score = $2, team2_score = $3, winner_team_id = $4,
         summary = case when summary = '' then $5 else summary end where id = $1`,
      [id, scoreText(match, 1), scoreText(match, 2), winner, match.result],
    );
    const lines = playerLines((await getLiveBalls(id)).filter((ball) => ball.batter || ball.bowler));
    for (const line of lines) {
      await sql(
        `insert into match_stats (match_id, registration_id, runs, balls, wickets, runs_conceded, balls_bowled)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (match_id, registration_id) do update set runs = excluded.runs, balls = excluded.balls,
           wickets = excluded.wickets, runs_conceded = excluded.runs_conceded, balls_bowled = excluded.balls_bowled`,
        [id, line.id, line.runs, line.balls, line.wickets, line.conceded, line.bowled],
      );
    }
    await logAction("Live match finished", id);
    return back(request, "saved");
  }

  return back(request, "invalid");
}
