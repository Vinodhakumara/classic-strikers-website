import { randomUUID } from "node:crypto";
import { cookieName, cookieOptions, deskPasswordOk, deskSecret, issueToken, scorerPasswordOk } from "@/lib/auth";
import { logAction, playerInfo } from "@/lib/audit";
import { auctionControl, bulkPlayers, saveLimits, saveMedia, savePassword, saveScorerPassword, saveStats, squadLimitProblem, undoAction } from "@/lib/desk-extra";
import { BLOCK_SLOTS, idOk, isUniqueViolation, oneOf, slugify, validSlug } from "@/lib/content";
import { clearReadCache, sql } from "@/lib/db";
import { field, forbidden, guardDesk, guardScorer, originOk, redirectTo } from "@/lib/http";
import { photoFile, processMedia, storePhoto } from "@/lib/photo";
import { checkEntry, updatePlayer } from "@/lib/registration";
import { allow, clientKey } from "@/lib/rate";
import { liveAuctionId } from "@/lib/auctions";
import { managedTournamentId, saveTournamentSetting, tournamentOf, tournamentSetting } from "@/lib/tournaments";
import { tournamentAction } from "@/lib/desk-tournaments";
import { groupAction } from "@/lib/desk-groups";
import { cspAction } from "@/lib/desk-csp";
import { themeAction } from "@/lib/desk-theme";
import { socialAction } from "@/lib/desk-social";
import { liveAction } from "@/lib/desk-live";
import { alertAction } from "@/lib/desk-alerts";
import { checkinAction } from "@/lib/desk-checkin";
import { importAction } from "@/lib/desk-import";
import { pollAction } from "@/lib/desk-polls";

const tabs = new Set(["tournaments", "season", "players", "auction", "points", "theme", "matches", "live", "polls", "checkin", "visitors", "alerts", "news", "pages", "media", "social", "history", "security"]);

function back(request: Request, tab: string, notice: string) {
  const safe = tabs.has(tab) ? tab : "season";
  return redirectTo(request, `/desk?tab=${safe}&notice=${notice}`);
}

async function tally(table: "registrations" | "updates" | "matches" | "pages") {
  const query = {
    registrations: `select count(*)::int as n from registrations where tournament_id = $1`,
    updates: `select count(*)::int as n from updates where tournament_id = $1`,
    matches: `select count(*)::int as n from matches where tournament_id = $1`,
    pages: `select count(*)::int as n from pages where $1 <> ''`,
  }[table];
  const rows = await sql<{ n: number | string }>(query, [await managedTournamentId()]);
  return Number(rows[0]?.n ?? 0);
}

async function handle(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (!originOk(request)) return forbidden();
  if (action === "login") return login(request);
  if (action === "logout") return logout(request);
  const blocked = action === "live" ? await guardScorer(request) : await guardDesk(request);
  if (blocked) return blocked;
  const form = await request.formData();
  try {
    if (action === "tournament") return await tournamentAction(request, form);
    if (action === "settings") return await saveSettings(request, form);
    if (action === "block") return await saveBlock(request, form);
    if (action === "team") return await saveTeam(request, form);
    if (action === "player") return await savePlayer(request, form);
    if (action === "match") return await saveMatch(request, form);
    if (action === "news") return await saveNews(request, form);
    if (action === "page") return await savePage(request, form);
    if (action === "password") return await savePassword(request, form);
    if (action === "undo") return await undoAction(request, form);
    if (action === "auction") return await auctionControl(request, form);
    if (action === "stats") return await saveStats(request, form);
    if (action === "media") return await saveMedia(request, form);
    if (action === "bulk") return await bulkPlayers(request, form);
    if (action === "group") return await groupAction(request, form);
    if (action === "csp") return await cspAction(request, form);
    if (action === "social") return await socialAction(request, form);
    if (action === "theme") return await themeAction(request, form);
    if (action === "live") return await liveAction(request, form);
    if (action === "polls") return await pollAction(request, form);
    if (action === "import") return await importAction(request, form);
    if (action === "alerts") return await alertAction(request, form);
    if (action === "checkin") return await checkinAction(request, form);
    if (action === "scorer") return await saveScorerPassword(request, form);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return back(request, action === "page" ? "pages" : "players", action === "page" ? "slug" : "taken");
    }
    console.error("desk save failed");
    return back(request, "season", "invalid");
  }
  return back(request, "season", "invalid");
}

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  try {
    return await handle(request, context);
  } finally {
    clearReadCache();
  }
}

async function login(request: Request) {
  if (!(await allow(`login:${clientKey(request)}`, 8, 15 * 60 * 1000))) return back(request, "season", "slow");
  const form = await request.formData();
  if (!deskSecret()) return back(request, "season", "unset");
  const password = field(form, "password");
  if (await deskPasswordOk(password)) {
    const response = redirectTo(request, "/desk?tab=season");
    response.cookies.set(cookieName, issueToken("admin"), cookieOptions());
    return response;
  }
  if (await scorerPasswordOk(password)) {
    const response = redirectTo(request, "/desk?tab=live");
    response.cookies.set(cookieName, issueToken("scorer"), cookieOptions());
    return response;
  }
  return back(request, "season", "mismatch");
}

async function logout(request: Request) {
  if (!originOk(request)) return forbidden();
  const response = redirectTo(request, "/desk");
  response.cookies.set(cookieName, "", { ...cookieOptions(), maxAge: 0 });
  return response;
}

async function saveSettings(request: Request, form: FormData) {
  const kind = field(form, "form");
  const tid = await managedTournamentId();
  if (kind === "limits") return saveLimits(request, form);
  if (kind === "gates") {
    for (const key of ["registration_open", "auction_open", "roster_public", "tiebreak"]) {
      await saveTournamentSetting(tid, key, form.get(key) === "on" ? "true" : "false");
    }
    await logAction("Settings changed");
    return back(request, "season", "saved");
  }
  if (kind === "auction") {
    const price = Number(field(form, "base_price"));
    if (!Number.isInteger(price) || price < 1 || price > 100000) return back(request, "season", "price");
    await saveTournamentSetting(tid, "base_price", String(price));
    await logAction("Settings changed");
    return back(request, "season", "saved");
  }
  if (kind !== "identity") return back(request, "season", "invalid");
  const club = field(form, "club_name");
  const tagline = field(form, "tagline");
  const season = field(form, "season_name");
  const contact = field(form, "contact_line");
  if (club.length < 2 || club.length > 40 || tagline.length > 140 || season.length < 2 || season.length > 60 || contact.length > 200) {
    return back(request, "season", "invalid");
  }
  const pairs: [string, string][] = [
    ["club_name", club],
    ["tagline", tagline],
    ["contact_line", contact],
  ];
  for (const [key, value] of pairs) {
    await sql(
      `insert into settings (key, value) values ($1, $2)
       on conflict (key) do update set value = excluded.value`,
      [key, value],
    );
  }
  await sql(`update tournaments set name = $1 where id = $2`, [season, tid]);
  await logAction("Settings changed");
  return back(request, "season", "saved");
}

async function saveBlock(request: Request, form: FormData) {
  const slot = field(form, "slot");
  const title = field(form, "title");
  const body = field(form, "body");
  if (!oneOf(slot, BLOCK_SLOTS) || title.length > 80 || body.length > 4000) return back(request, "season", "invalid");
  const rows = await sql<{ slot: string }>(
    `update blocks set title = $1, body = $2, updated_at = now() where slot = $3 and tournament_id = $4 returning slot`,
    [title, body, slot, await managedTournamentId()],
  );
  return back(request, "season", rows.length === 0 ? "invalid" : "saved");
}

async function saveTeam(request: Request, form: FormData) {
  const id = Number(field(form, "id"));
  const name = field(form, "name");
  const shortName = field(form, "short_name").toUpperCase();
  const note = field(form, "note");
  if ((id !== 1 && id !== 2) || name.length < 2 || name.length > 40 || !/^[A-Z0-9]{1,8}$/.test(shortName) || note.length > 160) {
    return back(request, "season", "invalid");
  }
  await sql(`update teams set name = $1, short_name = $2, note = $3 where id = $4 and tournament_id = $5`, [name, shortName, note, id, await managedTournamentId()]);
  await logAction("Group details edited");
  return back(request, "season", "saved");
}

async function savePlayer(request: Request, form: FormData) {
  const id = field(form, "id");
  const intent = field(form, "intent");
  if (!idOk(id)) return back(request, "players", "invalid");
  const before = await playerInfo(id);
  if (!before) return back(request, "players", "invalid");
  if (intent === "remove") {
    await sql(`delete from registrations where id = $1`, [id]);
    await logAction("Deleted a player", before.name);
    return back(request, "players", "saved");
  }
  if (intent === "check" || intent === "uncheck") {
    await sql(`update registrations set contact_checked = $1 where id = $2`, [intent === "check", id]);
    await logAction(intent === "check" ? "Contact checked" : "Contact check removed", before.name);
    return back(request, "players", "saved");
  }
  if (intent === "hide_photo" || intent === "show_photo") {
    await sql(`update registrations set photo_hidden = $1 where id = $2`, [intent === "hide_photo", id]);
    await logAction(intent === "hide_photo" ? "Photo hidden" : "Photo shown", before.name);
    return back(request, "players", "saved");
  }
  if (intent === "captain" || intent === "uncaptain") {
    await sql(`update registrations set is_captain = $1 where id = $2`, [intent === "captain", id]);
    await logAction(intent === "captain" ? "Made captain" : "Captain removed", before.name);
    return back(request, "players", "saved");
  }
  if (intent === "promote") {
    await sql(`update registrations set status = 'registered' where id = $1 and status = 'waitlist'`, [id]);
    await logAction("Taken off the waiting list", before.name);
    return back(request, "players", "saved");
  }
  if (intent === "release") {
    await logAction("Returned to the pool", before.name, before.state);
    await sql(
      `update registrations set team_id = null, auction_price = null, auction_id = null, status = 'registered' where id = $1 and status <> 'withdrawn'`,
      [id],
    );
    return back(request, "players", "saved");
  }
  if (intent === "withdraw") {
    await logAction("Withdrawn", before.name, before.state);
    await sql(
      `update registrations set status = 'withdrawn', team_id = null, auction_price = null, auction_id = null where id = $1`,
      [id],
    );
    return back(request, "players", "saved");
  }
  if (intent === "restore") {
    await logAction("Restored", before.name, before.state);
    await sql(`update registrations set status = 'registered' where id = $1 and status = 'withdrawn'`, [id]);
    return back(request, "players", "saved");
  }
  if (intent === "sell") {
    const team = Number(field(form, "team_id"));
    const raw = field(form, "price");
    if (team !== 1 && team !== 2) return back(request, "players", "invalid");
    const playerTournament = await tournamentOf(id);
    const base = Math.max(1, Number(await tournamentSetting(playerTournament, "base_price")) || 500);
    if (!/^\d{1,7}$/.test(raw) || Number(raw) < base) return back(request, "players", "price");
    const problem = await squadLimitProblem(team, id, Number(raw));
    if (problem) return back(request, "players", problem);
    await sql(
      `update registrations set team_id = $1, auction_price = $2, status = 'sold', auction_id = $4 where id = $3 and status <> 'withdrawn'`,
      [team, Number(raw), id, await liveAuctionId(playerTournament)],
    );
    await logAction("Placed in a group", `${before.name}: group ${team}, ${raw} CSP`, before.state);
    return back(request, "players", "saved");
  }
  if (intent !== "edit") return back(request, "players", "invalid");
  const checked = await checkEntry(form, { tournamentId: await tournamentOf(id), exceptId: id, photoRequired: false, checkDomain: false });
  if (!checked.entry) return back(request, "players", checked.problem);
  await updatePlayer(id, checked.entry.player);
  await logAction("Edited a player", before.name);
  const photo = checked.entry.photo;
  if (photo) await storePhoto(id, photo);
  return back(request, "players", "saved");
}

async function tournamentOfMatch(matchId: string): Promise<string> {
  const rows = await sql<{ tournament_id: string }>(`select tournament_id from matches where id = $1`, [matchId]);
  return rows[0]?.tournament_id ?? (await managedTournamentId());
}

async function setMatchLogo(matchId: string, tournamentId: string, logo: { data: Buffer; mime: string }) {
  const id = randomUUID();
  await sql(`insert into media (id, kind, title, link, mime, data, sort, tournament_id) values ($1, 'match', '', '', $2, $3, 0, $4)`, [id, logo.mime, logo.data, tournamentId]);
  await sql(`delete from media where id = (select logo_id from matches where id = $1) and id <> $2`, [matchId, id]);
  await sql(`update matches set logo_id = $2 where id = $1`, [matchId, id]);
}

async function saveMatch(request: Request, form: FormData) {
  const intent = field(form, "intent");
  if (intent === "remove") {
    const id = field(form, "id");
    if (!idOk(id)) return back(request, "matches", "invalid");
    await sql(`delete from media where id = (select logo_id from matches where id = $1)`, [id]);
    await sql(`delete from matches where id = $1`, [id]);
    await logAction("Match updated");
    return back(request, "matches", "saved");
  }
  const parsed = readMatch(form);
  if (!parsed) return back(request, "matches", "invalid");
  const upload = photoFile(form);
  const logo = upload ? await processMedia(upload, "team") : null;
  if (upload && !logo) return back(request, "matches", "photo");
  if (intent === "create") {
    if ((await tally("matches")) >= 80) return back(request, "matches", "full");
    const matchId = randomUUID();
    await sql(
      `insert into matches
        (id, label, played_on, venue, status, team1_score, team2_score, winner_team_id, summary, sort, motm_id, tournament_id)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [matchId, parsed.label, parsed.played, parsed.venue, parsed.status, parsed.team1, parsed.team2, parsed.winner, parsed.summary, parsed.sort, parsed.motm, await managedTournamentId()],
    );
    if (logo) await setMatchLogo(matchId, await managedTournamentId(), logo);
    await logAction("Match updated");
    return back(request, "matches", "saved");
  }
  if (intent !== "update" || !parsed.id) return back(request, "matches", "invalid");
  await sql(
    `update matches
     set label = $1, played_on = $2, venue = $3, status = $4, team1_score = $5, team2_score = $6,
         winner_team_id = $7, summary = $8, sort = $9, motm_id = $10
     where id = $11`,
    [parsed.label, parsed.played, parsed.venue, parsed.status, parsed.team1, parsed.team2, parsed.winner, parsed.summary, parsed.sort, parsed.motm, parsed.id],
  );
  if (logo) await setMatchLogo(parsed.id, await tournamentOfMatch(parsed.id), logo);
  if (!logo && form.get("remove_logo") === "on") await sql(`delete from media where id = (select logo_id from matches where id = $1)`, [parsed.id]);
  await logAction("Match updated");
  return back(request, "matches", "saved");
}

function readMatch(form: FormData) {
  const id = field(form, "id");
  const label = field(form, "label");
  const playedRaw = field(form, "played_on");
  const venue = field(form, "venue");
  const status = field(form, "status");
  const team1 = field(form, "team1_score");
  const team2 = field(form, "team2_score");
  const summary = field(form, "summary");
  const sort = Number(field(form, "sort") || "0");
  const winnerField = field(form, "winner");
  const motmField = field(form, "motm");
  if (motmField !== "" && !idOk(motmField)) return null;
  if (label.length < 2 || label.length > 60) return null;
  if (playedRaw !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(playedRaw)) return null;
  if (venue.length > 80 || team1.length > 40 || team2.length > 40 || summary.length > 1000) return null;
  if (status !== "upcoming" && status !== "completed") return null;
  if (!Number.isInteger(sort) || sort < 0 || sort > 999) return null;
  let winner: number | null = null;
  if (status === "completed") {
    if (winnerField === "1" || winnerField === "2") winner = Number(winnerField);
    else if (winnerField !== "draw") return null;
  }
  return {
    id: idOk(id) ? id : "",
    label,
    played: playedRaw || null,
    venue,
    status,
    team1,
    team2,
    winner,
    summary,
    sort,
    motm: motmField || null,
  };
}

async function saveNews(request: Request, form: FormData) {
  const intent = field(form, "intent");
  if (intent === "remove") {
    const id = field(form, "id");
    if (!idOk(id)) return back(request, "news", "invalid");
    await sql(`delete from updates where id = $1`, [id]);
    await logAction("News updated");
    return back(request, "news", "saved");
  }
  const title = field(form, "title");
  const body = field(form, "body");
  const published = form.get("published") === "on";
  if (title.length < 2 || title.length > 120 || body.length < 1 || body.length > 4000) return back(request, "news", "invalid");
  if (intent === "create") {
    if ((await tally("updates")) >= 200) return back(request, "news", "full");
    await sql(`insert into updates (id, title, body, published, tournament_id) values ($1, $2, $3, $4, $5)`, [randomUUID(), title, body, published, await managedTournamentId()]);
    await logAction("News updated");
    return back(request, "news", "saved");
  }
  if (intent !== "update") return back(request, "news", "invalid");
  const id = field(form, "id");
  if (!idOk(id)) return back(request, "news", "invalid");
  await sql(`update updates set title = $1, body = $2, published = $3 where id = $4`, [title, body, published, id]);
  await logAction("News updated");
  return back(request, "news", "saved");
}

async function savePage(request: Request, form: FormData) {
  const intent = field(form, "intent");
  if (intent === "remove") {
    const id = field(form, "id");
    if (!idOk(id)) return back(request, "pages", "invalid");
    await sql(`delete from pages where id = $1`, [id]);
    await logAction("Page updated");
    return back(request, "pages", "saved");
  }
  const title = field(form, "title");
  const summary = field(form, "summary");
  const body = field(form, "body");
  const slug = slugify(field(form, "slug") || title);
  const sort = Number(field(form, "sort") || "100");
  const showInNav = form.get("show_in_nav") === "on";
  const published = form.get("published") === "on";
  if (title.length < 2 || title.length > 80 || !validSlug(slug) || summary.length > 300 || body.length > 8000) {
    return back(request, "pages", "invalid");
  }
  if (!Number.isInteger(sort) || sort < 0 || sort > 999) return back(request, "pages", "invalid");
  if (intent === "create") {
    if ((await tally("pages")) >= 30) return back(request, "pages", "full");
    await sql(
      `insert into pages (id, slug, title, summary, body, show_in_nav, sort, published)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [randomUUID(), slug, title, summary, body, showInNav, sort, published],
    );
    await logAction("Page updated");
    return back(request, "pages", "saved");
  }
  if (intent !== "update") return back(request, "pages", "invalid");
  const id = field(form, "id");
  if (!idOk(id)) return back(request, "pages", "invalid");
  await sql(
    `update pages
     set slug = $1, title = $2, summary = $3, body = $4, show_in_nav = $5, sort = $6, published = $7
     where id = $8`,
    [slug, title, summary, body, showInNav, sort, published, id],
  );
  await logAction("Page updated");
  return back(request, "pages", "saved");
}
