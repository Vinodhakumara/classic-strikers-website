import {
  BATTING,
  BATTING_ORDER,
  BOWLING,
  ROLES,
  decimal,
  normalizeProfileUrl,
  oneOf,
  validName,
  validProfileUrl,
  validScoreText,
  whole,
} from "@/lib/content";
import { genuineEmail, genuineMobile, genuineName } from "@/lib/genuine";

export type PlayerInput = {
  fullName: string;
  phone: string;
  email: string;
  role: string;
  batting: string;
  battingOrder: string;
  bowling: string;
  area: string;
  notes: string;
  profile: string;
  matches: number | null;
  runs: number | null;
  highScore: string;
  battingAvg: number | null;
  strikeRate: number | null;
  wickets: number | null;
  economy: number | null;
  bestBowling: string;
};

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export type PlayerResult = { player: PlayerInput; problem?: undefined } | { player?: undefined; problem: string };

const bad = (problem: string): PlayerResult => ({ problem });

export function readPlayer(form: FormData): PlayerResult {
  const fullName = text(form, "full_name");
  const phone = genuineMobile(text(form, "phone"));
  const email = genuineEmail(text(form, "email"));
  const role = text(form, "role");
  const batting = text(form, "batting");
  const battingOrder = text(form, "batting_order");
  const bowling = text(form, "bowling");
  const area = text(form, "area");
  const notes = text(form, "notes");
  const profile = normalizeProfileUrl(text(form, "ch_profile"));
  const highScore = text(form, "ch_high_score");
  const bestBowling = text(form, "ch_best_bowling");

  const matches = whole(text(form, "ch_matches"), 0, 5000);
  const runs = whole(text(form, "ch_runs"), 0, 200000);
  const wickets = whole(text(form, "ch_wickets"), 0, 5000);
  const battingAvg = decimal(text(form, "ch_bat_avg"), 0, 999);
  const strikeRate = decimal(text(form, "ch_strike_rate"), 0, 999);
  const economy = decimal(text(form, "ch_economy"), 0, 99);

  if (!validName(fullName) || !genuineName(fullName)) return bad("name");
  if (!phone) return bad("phone");
  if (!email) return bad("email");
  if (area.length > 80 || notes.length > 400) return bad("invalid");
  if (!oneOf(role, ROLES) || !oneOf(batting, BATTING) || !oneOf(battingOrder, BATTING_ORDER)) return bad("invalid");
  if (bowling !== "" && !oneOf(bowling, BOWLING)) return bad("invalid");
  if (!validProfileUrl(profile)) return bad("profile");
  if (!validScoreText(highScore) || !/^[0-9/ -]{0,10}$/.test(bestBowling)) return bad("stats");
  if (
    matches === undefined ||
    runs === undefined ||
    wickets === undefined ||
    battingAvg === undefined ||
    strikeRate === undefined ||
    economy === undefined
  ) {
    return bad("stats");
  }

  return {
    player: {
      fullName,
      phone,
      email,
      role,
      batting,
      battingOrder,
      bowling,
      area,
      notes,
      profile,
      matches,
      runs,
      highScore,
      battingAvg,
      strikeRate,
      wickets,
      economy,
      bestBowling,
    },
  };
}
