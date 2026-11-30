import "server-only";

import { randomUUID } from "node:crypto";
import { deskPasswordOk, hashPassword } from "@/lib/auth";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { logAction, playerInfo, restoreState, type PlayerState } from "@/lib/audit";
import { clientKey, allow } from "@/lib/rate";
import { photoFile, processMedia } from "@/lib/photo";

export async function squadLimitProblem(teamId: number, playerId: string, price: number): Promise<"squadfull" | "purse" | null> {
  const limits = await sql<{ key: string; value: string }>(`select key, value from settings where key in ('max_squad', 'max_purse')`);
  const maxSquad = Number(limits.find((row) => row.key === "max_squad")?.value) || 0;
  const maxPurse = Number(limits.find((row) => row.key === "max_purse")?.value) || 0;
  if (maxSquad === 0 && maxPurse === 0) return null;
  const rows = await sql<{ n: number | string; spent: number | string }>(
    `select count(*)::int as n, coalesce(sum(auction_price), 0)::int as spent
     from registrations where team_id = $1 and status = 'sold' and id <> $2`,
    [teamId, playerId],
  );
  const count = Number(rows[0]?.n ?? 0);
  const spent = Number(rows[0]?.spent ?? 0);
  if (maxSquad > 0 && count + 1 > maxSquad) return "squadfull";
  if (maxPurse > 0 && spent + price > maxPurse) return "purse";
  return null;
}

async function logBid(playerId: string, kind: "open" | "bid" | "sold" | "unsold", amount: number, teamId: number | null = null) {
  await sql(`insert into auction_bids (registration_id, kind, amount, team_id) values ($1, $2, $3, $4)`, [playerId, kind, amount, teamId]);
}

const BULK_INTENTS = new Set(["check", "withdraw", "restore", "promote", "hide_photo", "show_photo"]);

export async function bulkPlayers(request: Request, form: FormData) {
  const intent = field(form, "bulk");
  const ids = [...new Set(form.getAll("ids").filter((value): value is string => typeof value === "string" && idOk(value)))].slice(0, 200);
  if (!BULK_INTENTS.has(intent) || ids.length === 0) return back(request, "players", "nopick");
  const updates: Record<string, string> = {
    check: `update registrations set contact_checked = true where id = any($1)`,
    withdraw: `update registrations set status = 'withdrawn', team_id = null, auction_price = null where id = any($1)`,
    restore: `update registrations set status = 'registered' where id = any($1) and status = 'withdrawn'`,
    promote: `update registrations set status = 'registered' where id = any($1) and status = 'waitlist'`,
    hide_photo: `update registrations set photo_hidden = true where id = any($1)`,
    show_photo: `update registrations set photo_hidden = false where id = any($1)`,
  };
  await sql(updates[intent], [ids]);
  await logAction(`Bulk action: ${intent.replace("_", " ")}`, `${ids.length} players`);
  return back(request, "players", "saved");
}

export async function saveLimits(request: Request, form: FormData) {
  const whole = (name: string, max: number) => {
    const raw = field(form, name);
    if (raw === "") return 0;
    const value = Number(raw);
    return Number.isInteger(value) && value >= 0 && value <= max ? value : null;
  };
  const maxPlayers = whole("max_players", 2000);
  const maxSquad = whole("max_squad", 60);
  const maxPurse = whole("max_purse", 10000000);
  const deadline = field(form, "registration_deadline");
  const auction = field(form, "auction_date");
  if (maxPlayers === null || maxPlayers < 1 || maxSquad === null || maxPurse === null) return back(request, "season", "invalid");
  if (deadline !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return back(request, "season", "invalid");
  if (auction !== "" && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(auction)) return back(request, "season", "invalid");
  const pairs: [string, string][] = [
    ["max_players", String(maxPlayers)],
    ["max_squad", String(maxSquad)],
    ["max_purse", String(maxPurse)],
    ["registration_deadline", deadline],
    ["auction_date", auction],
  ];
  for (const [key, value] of pairs) {
    await sql(`insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value`, [key, value]);
  }
  await logAction("Limits and dates changed");
  return back(request, "season", "saved");
}

const back = (request: Request, tab: string, notice: string) => redirectTo(request, `/desk?tab=${tab}&notice=${notice}`);

export async function savePassword(request: Request, form: FormData) {
  if (!(await allow(`pw:${clientKey(request)}`, 8, 15 * 60 * 1000))) return back(request, "security", "slow");
  const current = field(form, "current");
  const next = String(form.get("next") ?? "");
  const again = String(form.get("again") ?? "");
  if (!(await deskPasswordOk(current))) return back(request, "security", "pwwrong");
  if (next.length < 8 || next.length > 100 || next !== again) return back(request, "security", "pwbad");
  await sql(
    `insert into settings (key, value) values ('admin_password_hash', $1)
     on conflict (key) do update set value = excluded.value`,
    [hashPassword(next)],
  );
  await logAction("Desk password changed");
  return back(request, "security", "pwdone");
}

export async function undoAction(request: Request, form: FormData) {
  const id = Number(field(form, "id"));
  if (!Number.isInteger(id)) return back(request, "history", "invalid");
  const rows = await sql<{ undo: PlayerState | null; detail: string }>(`select undo, detail from audit_log where id = $1`, [id]);
  const undo = rows[0]?.undo;
  if (!undo || undo.type !== "player_state") return back(request, "history", "invalid");
  const ok = await restoreState(undo);
  await sql(`update audit_log set undo = null where id = $1`, [id]);
  if (ok) await logAction("Undid an action", rows[0]?.detail ?? "");
  return back(request, "history", ok ? "undone" : "invalid");
}

async function boardSettings() {
  const rows = await sql<{ key: string; value: string }>(
    `select key, value from settings where key in ('block_player', 'block_bid', 'base_price')`,
  );
  const get = (key: string) => rows.find((row) => row.key === key)?.value ?? "";
  return {
    player: get("block_player"),
    bid: Number(get("block_bid")) || 0,
    base: Math.max(1, Number(get("base_price")) || 50),
  };
}

async function setBoard(player: string, bid: number) {
  for (const [key, value] of [["block_player", player], ["block_bid", String(bid)]]) {
    await sql(`insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value`, [key, value]);
  }
}

async function setting(key: string): Promise<string> {
  const rows = await sql<{ value: string }>(`select value from settings where key = $1`, [key]);
  return rows[0]?.value ?? "";
}

async function saveSetting(key: string, value: string) {
  await sql(`insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value`, [key, value]);
}

async function timerSeconds(): Promise<number> {
  const raw = await setting("bid_timer_seconds");
  return raw === "" ? 30 : Math.min(300, Math.max(0, Number(raw) || 0));
}

async function startTimer(seconds: number) {
  await saveSetting("block_timer_end", seconds > 0 ? String(Date.now() + seconds * 1000) : "");
}

export async function auctionControl(request: Request, form: FormData) {
  const intent = field(form, "intent");
  const board = await boardSettings();

  if (intent === "timer_seconds") {
    const seconds = Number(field(form, "seconds"));
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 300) return back(request, "auction", "invalid");
    await saveSetting("bid_timer_seconds", String(seconds));
    return back(request, "auction", "saved");
  }

  if (intent === "put" || intent === "draw") {
    let id = field(form, "id");
    if (intent === "draw") {
      const pool = await sql<{ id: string }>(`select id from registrations where status = 'registered' order by random() limit 1`);
      id = pool[0]?.id ?? "";
    }
    const info = idOk(id) ? await playerInfo(id) : null;
    if (!info || info.state.status !== "registered") return back(request, "auction", "invalid");
    await setBoard(id, board.base);
    await startTimer(await timerSeconds());
    await logBid(id, "open", board.base);
    await logAction("Put on the block", info.name);
    return back(request, "auction", "saved");
  }

  if (!board.player) return back(request, "auction", "invalid");

  if (intent === "bid") {
    const bump = Number(field(form, "bump"));
    const typed = field(form, "price");
    const price = bump > 0 ? Math.max(board.bid, board.base) + bump : Number(typed);
    if (!Number.isInteger(price) || price < board.base || price > 100000) return back(request, "auction", "price");
    await setBoard(board.player, price);
    await startTimer(await timerSeconds());
    await logBid(board.player, "bid", price);
    return back(request, "auction", "saved");
  }

  if (intent === "undo_bid") {
    const recent = await sql<{ id: number | string; kind: string; amount: number }>(
      `select id, kind, amount from auction_bids where registration_id = $1 order by id desc limit 2`,
      [board.player],
    );
    if (recent[0]?.kind !== "bid" || !recent[1]) return back(request, "auction", "invalid");
    await sql(`delete from auction_bids where id = $1`, [recent[0].id]);
    await setBoard(board.player, Number(recent[1].amount));
    await startTimer(await timerSeconds());
    await logAction("Undid the last bid", `Back to Rs. ${Number(recent[1].amount)}`);
    return back(request, "auction", "saved");
  }

  if (intent === "timer_restart") {
    await startTimer((await timerSeconds()) || 30);
    return back(request, "auction", "saved");
  }

  if (intent === "timer_add") {
    const end = Number(await setting("block_timer_end")) || 0;
    await saveSetting("block_timer_end", String(Math.max(end, Date.now()) + 10_000));
    return back(request, "auction", "saved");
  }

  if (intent === "timer_stop") {
    await startTimer(0);
    return back(request, "auction", "saved");
  }

  if (intent === "clear") {
    await logBid(board.player, "unsold", Math.max(board.bid, board.base));
    await setBoard("", board.base);
    await startTimer(0);
    return back(request, "auction", "saved");
  }

  if (intent === "sold") {
    const team = Number(field(form, "team_id"));
    const info = await playerInfo(board.player);
    if ((team !== 1 && team !== 2) || !info || info.state.status === "withdrawn") return back(request, "auction", "invalid");
    const price = Math.max(board.bid, board.base);
    const problem = await squadLimitProblem(team, board.player, price);
    if (problem) return back(request, "auction", problem);
    await sql(`update registrations set team_id = $1, auction_price = $2, status = 'sold' where id = $3`, [team, price, board.player]);
    await logBid(board.player, "sold", price, team);
    const teamName = await sql<{ name: string }>(`select name from teams where id = $1`, [team]);
    await logAction("Sold", `${info.name} to ${teamName[0]?.name ?? `group ${team}`} for Rs. ${price}`, info.state);
    await setBoard("", board.base);
    await startTimer(0);
    return back(request, "auction", "sold");
  }
  return back(request, "auction", "invalid");
}

function parseOvers(text: string): number | null {
  if (text === "") return 0;
  if (!/^\d{1,3}(\.[0-5])?$/.test(text)) return null;
  const [whole, part = "0"] = text.split(".");
  return Number(whole) * 6 + Number(part);
}

export async function saveStats(request: Request, form: FormData) {
  const intent = field(form, "intent");
  const match = field(form, "match_id");
  const player = field(form, "registration_id");
  if (!idOk(match) || !idOk(player)) return back(request, "matches", "invalid");
  if (intent === "remove") {
    await sql(`delete from match_stats where match_id = $1 and registration_id = $2`, [match, player]);
    return back(request, "matches", "saved");
  }
  const num = (name: string, max: number) => {
    const raw = field(form, name);
    if (raw === "") return 0;
    const value = Number(raw);
    return Number.isInteger(value) && value >= 0 && value <= max ? value : null;
  };
  const runs = num("runs", 500);
  const balls = num("balls", 600);
  const wickets = num("wickets", 10);
  const conceded = num("runs_conceded", 500);
  const bowled = parseOvers(field(form, "overs"));
  if ([runs, balls, wickets, conceded, bowled].includes(null)) return back(request, "matches", "invalid");
  const exists = await sql<{ n: number }>(
    `select (select count(*) from matches where id = $1) + (select count(*) from registrations where id = $2 and status <> 'withdrawn') as n`,
    [match, player],
  );
  if (Number(exists[0]?.n) !== 2) return back(request, "matches", "invalid");
  await sql(
    `insert into match_stats (match_id, registration_id, runs, balls, wickets, runs_conceded, balls_bowled)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (match_id, registration_id) do update set runs = excluded.runs, balls = excluded.balls,
       wickets = excluded.wickets, runs_conceded = excluded.runs_conceded, balls_bowled = excluded.balls_bowled`,
    [match, player, runs, balls, wickets, conceded, bowled],
  );
  return back(request, "matches", "saved");
}

function safeLink(value: string): string | null {
  if (value === "") return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function saveMedia(request: Request, form: FormData) {
  const intent = field(form, "intent");
  if (intent === "remove" || intent === "toggle") {
    const id = field(form, "id");
    if (!idOk(id)) return back(request, "media", "invalid");
    if (intent === "remove") await sql(`delete from media where id = $1`, [id]);
    else await sql(`update media set published = not published where id = $1`, [id]);
    return back(request, "media", "saved");
  }
  if (intent !== "add") return back(request, "media", "invalid");
  const kind = field(form, "kind");
  const title = field(form, "title");
  const link = safeLink(field(form, "link"));
  const sort = Number(field(form, "sort") || "100");
  if ((kind !== "gallery" && kind !== "sponsor") || title.length > 80 || link === null || !Number.isInteger(sort) || sort < 0 || sort > 999) {
    return back(request, "media", "invalid");
  }
  const limit = kind === "gallery" ? 60 : 20;
  const count = await sql<{ n: number | string }>(`select count(*)::int as n from media where kind = $1`, [kind]);
  if (Number(count[0]?.n ?? 0) >= limit) return back(request, "media", "full");
  const file = photoFile(form);
  const processed = file ? await processMedia(file, kind) : null;
  if (!processed) return back(request, "media", "photo");
  await sql(
    `insert into media (id, kind, title, link, mime, data, sort) values ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), kind, title, kind === "sponsor" ? link : "", processed.mime, processed.data, sort],
  );
  await logAction("Added to media", `${kind}: ${title || "untitled"}`);
  return back(request, "media", "saved");
}
