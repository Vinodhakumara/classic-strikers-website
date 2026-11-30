import "server-only";

import { randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import { photoFile, processPhoto } from "@/lib/photo";
import { readPlayer, type PlayerInput } from "@/lib/player";
import { mailDomainExists } from "@/lib/verify";

export type Entry = { player: PlayerInput; photo: Buffer | null };
export type EntryResult = { entry: Entry; problem?: undefined } | { entry?: undefined; problem: string };

export async function checkEntry(
  form: FormData,
  options: { tournamentId: string; exceptId?: string; photoRequired: boolean; checkDomain: boolean },
): Promise<EntryResult> {
  const read = readPlayer(form);
  if (!read.player) return { problem: read.problem };
  const player = read.player;
  if (options.checkDomain && !(await mailDomainExists(player.email))) return { problem: "email" };

  const upload = photoFile(form);
  const photo = upload ? await processPhoto(upload) : null;
  if ((upload && !photo) || (!upload && options.photoRequired)) return { problem: "photo" };

  const clash = await sql<{ phone: string; email: string }>(
    `select phone, email from registrations
     where tournament_id = $5 and id <> $4 and (phone = $1 or email = $2 or ($3 <> '' and lower(ch_profile) = lower($3)))
     limit 5`,
    [player.phone, player.email, player.profile, options.exceptId ?? "", options.tournamentId],
  );
  if (clash.some((row) => row.phone === player.phone)) return { problem: "taken" };
  if (clash.some((row) => row.email === player.email)) return { problem: "email_taken" };
  if (clash.length > 0) return { problem: "profile_taken" };
  return { entry: { player, photo } };
}

export function newEditToken(): string {
  return randomBytes(24).toString("base64url");
}

export function tokenOk(token: string): boolean {
  return /^[A-Za-z0-9_-]{20,64}$/.test(token);
}

export async function insertPlayer(id: string, tournamentId: string, player: PlayerInput, token: string, status: "registered" | "waitlist" = "registered"): Promise<void> {
  await sql(
    `insert into registrations
      (id, tournament_id, full_name, phone, email, role, batting, batting_order, bowling, area, notes,
       ch_profile, ch_matches, ch_runs, ch_high_score, ch_bat_avg, ch_strike_rate,
       ch_wickets, ch_economy, ch_best_bowling, rules_accepted_at, edit_token, status)
     values ($1, $22, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, now(), $20, $21)`,
    [
      id, player.fullName, player.phone, player.email, player.role, player.batting, player.battingOrder,
      player.bowling, player.area, player.notes, player.profile, player.matches, player.runs,
      player.highScore, player.battingAvg, player.strikeRate, player.wickets, player.economy,
      player.bestBowling, token, status, tournamentId,
    ],
  );
}

export async function updatePlayer(id: string, player: PlayerInput): Promise<void> {
  await sql(
    `update registrations
     set full_name = $1, phone = $2, email = $3, role = $4, batting = $5, batting_order = $6,
         bowling = $7, area = $8, notes = $9, ch_profile = $10, ch_matches = $11, ch_runs = $12,
         ch_high_score = $13, ch_bat_avg = $14, ch_strike_rate = $15, ch_wickets = $16,
         ch_economy = $17, ch_best_bowling = $18
     where id = $19`,
    [
      player.fullName, player.phone, player.email, player.role, player.batting, player.battingOrder,
      player.bowling, player.area, player.notes, player.profile, player.matches, player.runs,
      player.highScore, player.battingAvg, player.strikeRate, player.wickets, player.economy,
      player.bestBowling, id,
    ],
  );
}
