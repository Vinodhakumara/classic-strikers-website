import "server-only";

import { randomUUID } from "node:crypto";
import { deskPasswordOk, hashPassword } from "@/lib/auth";
import { idOk, parseBidSteps } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { logAction, playerInfo, restoreState, type PlayerState } from "@/lib/audit";
import { clientKey, allow } from "@/lib/rate";
import { liveAuction, setLiveAuction } from "@/lib/auctions";
import { groupInTournament } from "@/lib/desk-groups";
import { managedTournamentId, saveTournamentSetting, tournamentOf, tournamentSetting } from "@/lib/tournaments";
import { photoFile, processMedia } from "@/lib/photo";

export async function squadLimitProblem(teamId: number, playerId: string, price: number): Promise<"squadfull" | "purse" | null> {
  const tournamentId = await tournamentOf(playerId);
  const limits = await sql<{ key: string; value: string }>(`select key, value from tournament_settings where tournament_id = $1 and key in ('max_squad', 'max_purse')`, [tournamentId]);
  const maxSquad = Number(limits.find((row) => row.key === "max_squad")?.value) || 0;
  const maxPurse = Number(limits.find((row) => row.key === "max_purse")?.value) || 0;
  const rows = await sql<{ n: number | string; spent: number | string }>(
    `select count(*)::int as n, coalesce(sum(auction_price), 0)::int as spent
     from registrations where tournament_id = $3 and team_id = $1 and status = 'sold' and id <> $2`,
    [teamId, playerId, tournamentId],
  );
  const count = Number(rows[0]?.n ?? 0);
  const spent = Number(rows[0]?.spent ?? 0);
  if (maxSquad > 0 && count + 1 > maxSquad) return "squadfull";
  if (maxPurse > 0 && spent + price > maxPurse) return "purse";
  return null;
}

async function logBid(auctionId: string, playerId: string, kind: "open" | "bid" | "sold" | "unsold", amount: number, teamId: number | null = null) {
  await sql(`insert into auction_bids (auction_id, registration_id, kind, amount, team_id) values ($1, $2, $3, $4, $5)`, [auctionId, playerId, kind, amount, teamId]);
}

const BULK_INTENTS = new Set(["check", "withdraw", "restore", "promote", "hide_photo", "show_photo"]);

export async function bulkPlayers(request: Request, form: FormData) {
  const intent = field(form, "bulk");
  const ids = [...new Set(form.getAll("ids").filter((value): value is string => typeof value === "string" && idOk(value)))].slice(0, 200);
  if (intent === "move_group" && ids.length > 0) {
    const tid = await managedTournamentId();
    const raw = field(form, "group_id");
    const target = raw === "" ? null : await groupInTournament(raw, tid);
    if (raw !== "" && !target) return back(request, "players", "invalid");
    await sql(`update registrations set group_id = $1 where tournament_id = $2 and id = any($3)`, [target?.id ?? null, tid, ids]);
    await logAction("Bulk action: auction group", `${target?.name ?? "No group"}: ${ids.length} players`);
    return back(request, "players", target ? "group_moved" : "group_cleared");
  }
  if (!BULK_INTENTS.has(intent) || ids.length === 0) return back(request, "players", "nopick");
  const updates: Record<string, string> = {
    check: `update registrations set contact_checked = true where id = any($1)`,
    withdraw: `update registrations set status = 'withdrawn', team_id = null, auction_price = null, auction_id = null where id = any($1)`,
    restore: `update registrations set status = 'registered' where id = any($1) and status = 'withdrawn'`,
    promote: `update registrations set status = 'registered' where id = any($1) and status = 'waitlist'`,
    hide_photo: `update registrations set photo_hidden = true where id = any($1)`,
    show_photo: `update registrations set photo_hidden = false where id = any($1)`,
  };
  await sql(updates[intent].replace("id = any($1)", "tournament_id = $2 and id = any($1)"), [ids, await managedTournamentId()]);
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
  const tournamentId = await managedTournamentId();
  for (const [key, value] of pairs) await saveTournamentSetting(tournamentId, key, value);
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

export async function saveScorerPassword(request: Request, form: FormData) {
  if (!(await allow(`pw:${clientKey(request)}`, 8, 15 * 60 * 1000))) return back(request, "security", "slow");
  if (field(form, "intent") === "remove") {
    await sql(`delete from settings where key = 'scorer_password_hash'`);
    await logAction("Scorer password removed");
    return back(request, "security", "scorer_off");
  }
  if (!(await deskPasswordOk(field(form, "current")))) return back(request, "security", "pwwrong");
  const next = String(form.get("next") ?? "");
  if (next.length < 6 || next.length > 100) return back(request, "security", "scorer_bad");
  await sql(
    `insert into settings (key, value) values ('scorer_password_hash', $1)
     on conflict (key) do update set value = excluded.value`,
    [hashPassword(next)],
  );
  await logAction("Scorer password set");
  return back(request, "security", "scorer_on");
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

async function boardSettings(tid: string) {
  const [auction, base] = await Promise.all([liveAuction(tid), tournamentSetting(tid, "base_price")]);
  return {
    auction,
    player: auction?.blockPlayer ?? "",
    bid: auction?.blockBid ?? 0,
    timerEnd: auction?.timerEnd ?? 0,
    base: Math.max(1, Number(base) || 500),
  };
}

async function setBoard(auctionId: string, player: string, bid: number) {
  await sql(`update auctions set block_player = $2, block_bid = $3 where id = $1`, [auctionId, player === "" ? null : player, bid]);
}

async function timerSeconds(tid: string): Promise<number> {
  const raw = await tournamentSetting(tid, "bid_timer_seconds");
  return raw === "" ? 30 : Math.min(300, Math.max(0, Number(raw) || 0));
}

async function startTimer(auctionId: string, seconds: number) {
  await sql(`update auctions set timer_end = $2 where id = $1`, [auctionId, seconds > 0 ? Date.now() + seconds * 1000 : 0]);
}

const AUCTION_LIMIT = 20;

async function manageAuctions(request: Request, form: FormData, intent: string, tid: string) {
  const id = field(form, "auction_id");
  const name = field(form, "name");
  if (intent === "auction_create") {
    const count = await sql<{ n: number | string }>(`select count(*)::int as n from auctions where tournament_id = $1`, [tid]);
    if (Number(count[0]?.n ?? 0) >= AUCTION_LIMIT) return back(request, "auction", "auction_full");
    if (name.length < 2 || name.length > 60) return back(request, "auction", "auction_name");
    const created = randomUUID();
    await sql(`insert into auctions (id, name, tournament_id) values ($1, $2, $3)`, [created, name, tid]);
    if (form.get("go_live") === "on") await setLiveAuction(tid, created);
    await logAction("Created an auction", name);
    return back(request, "auction", form.get("go_live") === "on" ? "auction_live" : "auction_created");
  }
  const rows = idOk(id) ? await sql<{ name: string }>(`select name from auctions where id = $1 and tournament_id = $2`, [id, tid]) : [];
  const found = rows[0];
  if (!found) return back(request, "auction", "invalid");
  if (intent === "auction_rename") {
    if (name.length < 2 || name.length > 60) return back(request, "auction", "auction_name");
    await sql(`update auctions set name = $2 where id = $1`, [id, name]);
    await logAction("Renamed an auction", `${found.name} to ${name}`);
    return back(request, "auction", "saved");
  }
  if (intent === "auction_live") {
    await setLiveAuction(tid, id);
    await logAction("Auction went live", found.name);
    return back(request, "auction", "auction_live");
  }
  if (intent === "auction_remove") {
    const live = await liveAuction(tid);
    const sold = await sql<{ n: number | string }>(`select count(*)::int as n from registrations where auction_id = $1 and status = 'sold'`, [id]);
    if (live?.id === id || Number(sold[0]?.n ?? 0) > 0) return back(request, "auction", "auction_busy");
    await sql(`delete from auctions where id = $1`, [id]);
    await logAction("Removed an auction", found.name);
    return back(request, "auction", "auction_removed");
  }
  return back(request, "auction", "invalid");
}

export async function auctionControl(request: Request, form: FormData) {
  const intent = field(form, "intent");
  const tid = await managedTournamentId();
  if (intent.startsWith("auction_")) return manageAuctions(request, form, intent, tid);
  const board = await boardSettings(tid);
  const auction = board.auction;
  if (!auction) return back(request, "auction", "invalid");

  if (intent === "timer_seconds") {
    const seconds = Number(field(form, "seconds"));
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 300) return back(request, "auction", "invalid");
    await saveTournamentSetting(tid, "bid_timer_seconds", String(seconds));
    return back(request, "auction", "saved");
  }

  if (intent === "bid_steps") {
    const raw = field(form, "steps");
    if (!parseBidSteps(raw)) return back(request, "auction", "steps_bad");
    await saveTournamentSetting(tid, "bid_steps", raw.replace(/\s+/g, ""));
    return back(request, "auction", "saved");
  }

  if (intent === "put" || intent === "draw") {
    let id = field(form, "id");
    if (intent === "draw") {
      const from = field(form, "group_id");
      const pool = await sql<{ id: string }>(
        `select id from registrations
         where tournament_id = $1 and status = 'registered'
           and ($2 = '' or ($2 = 'none' and group_id is null) or group_id = $2)
         order by (unsold_count > 0), random() limit 1`,
        [tid, from],
      );
      if (!pool[0]) return back(request, "auction", "group_empty");
      id = pool[0].id;
    }
    const info = idOk(id) ? await playerInfo(id) : null;
    if (!info || info.state.status !== "registered") return back(request, "auction", "invalid");
    await setBoard(auction.id, id, board.base);
    await startTimer(auction.id, await timerSeconds(tid));
    await logBid(auction.id, id, "open", board.base);
    await logAction("Put on the block", info.name);
    return back(request, "auction", "saved");
  }

  if (intent === "pick") {
    if (board.player) return back(request, "auction", "pick_busy");
    const id = field(form, "id");
    const team = Number(field(form, "team_id"));
    if (!idOk(id) || (team !== 1 && team !== 2)) return back(request, "auction", "invalid");
    const found = await sql<{ id: string }>(`select id from registrations where id = $1 and tournament_id = $2 and status = 'registered' and unsold_count > 0`, [id, tid]);
    if (!found[0]) return back(request, "auction", "invalid");
    const price = field(form, "price") === "" ? board.base : Number(field(form, "price"));
    if (!Number.isInteger(price) || price < board.base || price > 100000) return back(request, "auction", "price");
    const problem = await squadLimitProblem(team, id, price);
    if (problem) return back(request, "auction", problem);
    const info = await playerInfo(id);
    if (!info) return back(request, "auction", "invalid");
    await sql(`update registrations set team_id = $1, auction_price = $2, status = 'sold', auction_id = $4 where id = $3`, [team, price, id, auction.id]);
    await logBid(auction.id, id, "sold", price, team);
    const teamName = await sql<{ name: string }>(`select name from teams where id = $1 and tournament_id = $2`, [team, tid]);
    await logAction("Picked from the unsold list", `${info.name} to ${teamName[0]?.name ?? `group ${team}`} for ${price} CSP`, info.state);
    return back(request, "auction", "sold");
  }

  if (!board.player) return back(request, "auction", "invalid");

  if (intent === "bid") {
    const bump = Number(field(form, "bump"));
    const typed = field(form, "price");
    const price = bump > 0 ? Math.max(board.bid, board.base) + bump : Number(typed);
    if (!Number.isInteger(price) || price < board.base || price > 100000) return back(request, "auction", "price");
    await setBoard(auction.id, board.player, price);
    await startTimer(auction.id, await timerSeconds(tid));
    await logBid(auction.id, board.player, "bid", price);
    return back(request, "auction", "saved");
  }

  if (intent === "undo_bid") {
    const recent = await sql<{ id: number | string; kind: string; amount: number }>(
      `select id, kind, amount from auction_bids where registration_id = $1 and auction_id = $2 order by id desc limit 2`,
      [board.player, auction.id],
    );
    if (recent[0]?.kind !== "bid" || !recent[1]) return back(request, "auction", "invalid");
    await sql(`delete from auction_bids where id = $1`, [recent[0].id]);
    await setBoard(auction.id, board.player, Number(recent[1].amount));
    await startTimer(auction.id, await timerSeconds(tid));
    await logAction("Undid the last bid", `Back to ${Number(recent[1].amount)} CSP`);
    return back(request, "auction", "saved");
  }

  if (intent === "timer_restart") {
    await startTimer(auction.id, (await timerSeconds(tid)) || 30);
    return back(request, "auction", "saved");
  }

  if (intent === "timer_add") {
    await sql(`update auctions set timer_end = $2 where id = $1`, [auction.id, Math.max(board.timerEnd, Date.now()) + 10_000]);
    return back(request, "auction", "saved");
  }

  if (intent === "timer_stop") {
    await startTimer(auction.id, 0);
    return back(request, "auction", "saved");
  }

  if (intent === "clear") {
    await sql(`update registrations set unsold_count = unsold_count + 1 where id = $1`, [board.player]);
    await logBid(auction.id, board.player, "unsold", Math.max(board.bid, board.base));
    await setBoard(auction.id, "", board.base);
    await startTimer(auction.id, 0);
    return back(request, "auction", "unsold");
  }

  if (intent === "sold") {
    const team = Number(field(form, "team_id"));
    const info = await playerInfo(board.player);
    if ((team !== 1 && team !== 2) || !info || info.state.status === "withdrawn") return back(request, "auction", "invalid");
    const price = Math.max(board.bid, board.base);
    const problem = await squadLimitProblem(team, board.player, price);
    if (problem) return back(request, "auction", problem);
    await sql(`update registrations set team_id = $1, auction_price = $2, status = 'sold', auction_id = $4 where id = $3`, [team, price, board.player, auction.id]);
    await logBid(auction.id, board.player, "sold", price, team);
    const teamName = await sql<{ name: string }>(`select name from teams where id = $1 and tournament_id = $2`, [team, tid]);
    await logAction("Sold", `${info.name} to ${teamName[0]?.name ?? `group ${team}`} for ${price} CSP`, info.state);
    await setBoard(auction.id, "", board.base);
    await startTimer(auction.id, 0);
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
    `select (select count(*) from matches where id = $1 and tournament_id = (select tournament_id from registrations where id = $2))
          + (select count(*) from registrations where id = $2 and status <> 'withdrawn') as n`,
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
  const tid = await managedTournamentId();
  const count = await sql<{ n: number | string }>(`select count(*)::int as n from media where tournament_id = $2 and kind = $1`, [kind, tid]);
  if (Number(count[0]?.n ?? 0) >= limit) return back(request, "media", "full");
  const file = photoFile(form);
  const processed = file ? await processMedia(file, kind) : null;
  if (!processed) return back(request, "media", "photo");
  await sql(
    `insert into media (id, kind, title, link, mime, data, sort, tournament_id) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [randomUUID(), kind, title, kind === "sponsor" ? link : "", processed.mime, processed.data, sort, tid],
  );
  await logAction("Added to media", `${kind}: ${title || "untitled"}`);
  return back(request, "media", "saved");
}
