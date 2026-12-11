import "server-only";

import { cache } from "react";
import { connection } from "next/server";
import { sql, sqlCached } from "@/lib/db";
import { DEFAULT_BID_STEPS, formatWhen, seriesSummary } from "@/lib/content";
import { liveAuction } from "@/lib/auctions";
import { liveTournamentId } from "@/lib/tournaments";
import { themeById } from "@/lib/themes";

export type Settings = {
  tournamentId: string;
  clubName: string;
  tagline: string;
  seasonName: string;
  registrationOpen: boolean;
  registrationSwitch: boolean;
  auctionOpen: boolean;
  rosterPublic: boolean;
  basePrice: number;
  contactLine: string;
  maxPlayers: number;
  maxSquad: number;
  maxPurse: number;
  registrationDeadline: string;
  auctionDate: string;
  tiebreak: boolean;
};

export type Block = { title: string; body: string };
export type BlockMap = Record<string, Block>;

export type Side = {
  id: number;
  name: string;
  shortName: string;
  note: string;
  logoId: string | null;
  wins: number;
};

export type Series = {
  sides: [Side, Side];
  draws: number;
  played: number;
  summary: string;
  tiebreak: { points: [number, number] } | null;
};

export type NewsItem = {
  id: string;
  title: string;
  body: string;
  published: boolean;
  createdOn: string;
};

export type MatchItem = {
  id: string;
  label: string;
  playedOn: string | null;
  venue: string;
  status: string;
  team1Score: string;
  team2Score: string;
  winnerTeamId: number | null;
  summary: string;
  sort: number;
  motmId: string | null;
  motmName: string;
  logoId: string | null;
};

export type PlayerStats = {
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

export type PublicPlayer = {
  id: string;
  tournamentId: string;
  fullName: string;
  role: string;
  batting: string;
  battingOrder: string;
  bowling: string;
  teamId: number | null;
  auctionPrice: number | null;
  status: string;
  photoV: number | null;
  photoHidden: boolean;
  isCaptain: boolean;
  stats: PlayerStats;
};

export type AdminPlayer = PublicPlayer & {
  groupId: string | null;
  unsoldCount: number;
  phone: string;
  email: string;
  area: string;
  notes: string;
  createdOn: string;
  rulesAccepted: boolean;
  contactChecked: boolean;
  editToken: string;
};

type PlayerRow = {
  id: string;
  tournament_id: string;
  full_name: string;
  role: string;
  batting: string;
  batting_order: string;
  bowling: string;
  team_id: number | null;
  auction_price: number | null;
  status: string;
  ch_profile: string;
  ch_matches: number | null;
  ch_runs: number | null;
  ch_high_score: string;
  ch_bat_avg: number | string | null;
  ch_strike_rate: number | string | null;
  ch_wickets: number | null;
  ch_economy: number | string | null;
  ch_best_bowling: string;
  photo_v: number | string | null;
  photo_hidden: boolean;
  is_captain: boolean;
};

const PLAYER_COLUMNS = `id, tournament_id, full_name, role, batting, batting_order, bowling, team_id, auction_price, status,
  ch_profile, ch_matches, ch_runs, ch_high_score, ch_bat_avg::float8 as ch_bat_avg,
  ch_strike_rate::float8 as ch_strike_rate, ch_wickets, ch_economy::float8 as ch_economy, ch_best_bowling,
  (select extract(epoch from updated_at)::bigint from player_photos where registration_id = registrations.id) as photo_v,
  photo_hidden, is_captain`;

function num(value: number | string | null): number | null {
  return value == null ? null : Number(value);
}

export type ClubPage = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  showInNav: boolean;
  sort: number;
  published: boolean;
};

export type NavPage = { slug: string; title: string };

function flag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return value === "true";
}

function text(rows: { key: string; value: string }[], key: string, fallback: string): string {
  return rows.find((row) => row.key === key)?.value ?? fallback;
}

export const getLiveTournamentId = cache(async (): Promise<string> => {
  await connection();
  return liveTournamentId();
});

export async function scope(tournamentId?: string): Promise<string> {
  return tournamentId ?? (await getLiveTournamentId());
}

const TOURNAMENT_KEYS = new Set([
  "registration_open", "auction_open", "roster_public", "base_price", "max_players", "max_squad", "max_purse",
  "registration_deadline", "auction_date", "tiebreak", "bid_timer_seconds", "live_auction", "season_name",
]);

export const getSettings = cache(async (tournamentId?: string): Promise<Settings> => {
  await connection();
  const id = await scope(tournamentId);
  const [club, own, named] = await Promise.all([
    sqlCached<{ key: string; value: string }>(`select key, value from settings`),
    sqlCached<{ key: string; value: string }>(`select key, value from tournament_settings where tournament_id = $1`, [id]),
    sqlCached<{ name: string }>(`select name from tournaments where id = $1`, [id]),
  ]);
  const rows = [
    ...own,
    { key: "season_name", value: named[0]?.name ?? "Club tournament" },
    ...club.filter((row) => !TOURNAMENT_KEYS.has(row.key)),
  ];
  const registrationSwitch = flag(rows.find((row) => row.key === "registration_open")?.value, true);
  const registrationDeadline = text(rows, "registration_deadline", "");
  const closesAt = deadlineTime(registrationDeadline);
  return {
    tournamentId: id,
    clubName: text(rows, "club_name", "Classic Strikers"),
    tagline: text(rows, "tagline", "One club. Two groups. Most wins takes the tournament."),
    seasonName: text(rows, "season_name", "Club tournament"),
    registrationOpen: registrationSwitch && (closesAt === null || Date.now() < closesAt),
    registrationSwitch,
    auctionOpen: flag(rows.find((row) => row.key === "auction_open")?.value, false),
    rosterPublic: flag(rows.find((row) => row.key === "roster_public")?.value, true),
    basePrice: Math.max(1, Number(text(rows, "base_price", "500")) || 500),
    contactLine: text(rows, "contact_line", "The club desk answers questions about registration and the series."),
    maxPlayers: Math.max(1, Number(text(rows, "max_players", "400")) || 400),
    maxSquad: Math.max(0, Number(text(rows, "max_squad", "0")) || 0),
    maxPurse: Math.max(0, Number(text(rows, "max_purse", "0")) || 0),
    registrationDeadline,
    auctionDate: text(rows, "auction_date", ""),
    tiebreak: flag(rows.find((row) => row.key === "tiebreak")?.value, false),
  };
});

export function deadlineTime(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const time = Date.parse(`${date}T23:59:59+05:30`);
  return Number.isNaN(time) ? null : time;
}

export function countdownFor(settings: Settings): { target: number; label: string } | null {
  const now = Date.now();
  const closesAt = deadlineTime(settings.registrationDeadline);
  if (settings.registrationOpen && closesAt !== null && closesAt > now) return { target: closesAt, label: "Registration closes in" };
  const auctionAt = auctionTime(settings.auctionDate);
  if (auctionAt !== null && auctionAt > now) return { target: auctionAt, label: "Auction starts in" };
  return null;
}

export function auctionTime(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const time = Date.parse(`${value}:00+05:30`);
  return Number.isNaN(time) ? null : time;
}

export const getBlocks = cache(async (tournamentId?: string): Promise<BlockMap> => {
  await connection();
  const rows = await sqlCached<{ slot: string; title: string; body: string }>(
    `select slot, title, body from blocks where tournament_id = $1 order by sort`,
    [await scope(tournamentId)],
  );
  const map: BlockMap = {};
  for (const row of rows) map[row.slot] = { title: row.title, body: row.body };
  return map;
});

export function block(map: BlockMap, slot: string, title: string, body: string): Block {
  return map[slot] ?? { title, body };
}

export const getSeries = cache(async (tournamentId?: string): Promise<Series> => {
  await connection();
  const tid = await scope(tournamentId);
  const [teams, themeRows, logos, winRows, drawRows, playedRows] = await Promise.all([
    sqlCached<{ id: number; name: string; short_name: string; note: string }>(`select id, name, short_name, note from teams where tournament_id = $1 order by id`, [tid]),
    sqlCached<{ key: string; value: string }>(`select key, value from tournament_settings where tournament_id = $1 and key in ('theme', 'theme_assets')`, [tid]),
    sqlCached<{ id: string; kind: string }>(`select id, kind from media where tournament_id = $1 and kind in ('team1', 'team2') and published order by created_at desc`, [tid]),
    sqlCached<{ winner_team_id: number; wins: number | string }>(
      `select winner_team_id, count(*)::int as wins
     from matches
     where tournament_id = $1 and status = 'completed' and winner_team_id is not null
     group by winner_team_id`,
      [tid],
    ),
    sqlCached<{ draws: number | string }>(`select count(*)::int as draws from matches where tournament_id = $1 and status = 'completed' and winner_team_id is null`, [tid]),
    sqlCached<{ played: number | string }>(`select count(*)::int as played from matches where tournament_id = $1 and status = 'completed'`, [tid]),
  ]);
  const themeAssets = themeRows.find((row) => row.key === "theme_assets")?.value === "true" ? themeById(themeRows.find((row) => row.key === "theme")?.value ?? "").assets : undefined;
  const wins = new Map(winRows.map((row) => [Number(row.winner_team_id), Number(row.wins)]));
  const sides = [1, 2].map((id) => {
    const team = teams.find((item) => Number(item.id) === id);
    return {
      id,
      name: team?.name ?? (id === 1 ? "Group A" : "Group B"),
      shortName: team?.short_name ?? String(id),
      note: team?.note ?? "",
      logoId: logos.find((row) => row.kind === `team${id}`)?.id ?? (id === 1 ? themeAssets?.team1 : themeAssets?.team2) ?? null,
      wins: wins.get(id) ?? 0,
    };
  }) as [Side, Side];
  const draws = Number(drawRows[0]?.draws ?? 0);
  const played = Number(playedRows[0]?.played ?? 0);
  let tiebreak: Series["tiebreak"] = null;
  if (sides[0].wins === sides[1].wins) {
    const setting = await sql<{ value: string }>(`select value from tournament_settings where tournament_id = $1 and key = 'tiebreak'`, [tid]);
    if (setting[0]?.value === "true") {
      const rows = await sql<{ team_id: number; points: number | string }>(
        `select r.team_id, sum(s.runs + 25 * s.wickets) as points
         from match_stats s join registrations r on r.id = s.registration_id
         where r.tournament_id = $1 and r.team_id is not null group by r.team_id`,
        [tid],
      );
      const points = [1, 2].map((id) => Number(rows.find((row) => Number(row.team_id) === id)?.points ?? 0)) as [number, number];
      if (points[0] + points[1] > 0) tiebreak = { points };
    }
  }
  return {
    sides,
    draws,
    played,
    summary: seriesSummary(sides[0], sides[1], draws, tiebreak?.points),
    tiebreak,
  };
});

export const getNavPages = cache(async (): Promise<NavPage[]> => {
  await connection();
  return sqlCached<NavPage>(
    `select slug, title from pages where published = true and show_in_nav = true order by sort, title`,
  );
});

export const getClubPage = cache(async (slug: string): Promise<ClubPage | null> => {
  await connection();
  const rows = await sql<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    body: string;
    show_in_nav: boolean;
    sort: number;
    published: boolean;
  }>(
    `select id, slug, title, summary, body, show_in_nav, sort, published from pages where slug = $1`,
    [slug],
  );
  const row = rows[0];
  if (!row || !row.published) return null;
  return mapPage(row);
});

export async function getAllPages(): Promise<ClubPage[]> {
  await connection();
  const rows = await sql<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    body: string;
    show_in_nav: boolean;
    sort: number;
    published: boolean;
  }>(`select id, slug, title, summary, body, show_in_nav, sort, published from pages order by sort, title`);
  return rows.map(mapPage);
}

function mapPage(row: {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  show_in_nav: boolean;
  sort: number;
  published: boolean;
}): ClubPage {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    body: row.body,
    showInNav: Boolean(row.show_in_nav),
    sort: Number(row.sort),
    published: Boolean(row.published),
  };
}

export const getNews = cache(async (onlyPublished: boolean, tournamentId?: string): Promise<NewsItem[]> => {
  await connection();
  const rows = await sql<{
    id: string;
    title: string;
    body: string;
    published: boolean;
    created_at: string | Date;
  }>(
    onlyPublished
      ? `select id, title, body, published, created_at from updates where tournament_id = $1 and published = true order by created_at desc`
      : `select id, title, body, published, created_at from updates where tournament_id = $1 order by created_at desc`,
    [await scope(tournamentId)],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    published: Boolean(row.published),
    createdOn: formatWhen(row.created_at),
  }));
});

export const getMatches = cache(async (tournamentId?: string): Promise<MatchItem[]> => {
  await connection();
  const rows = await sql<{
    id: string;
    label: string;
    played_on: string | null;
    venue: string;
    status: string;
    team1_score: string;
    team2_score: string;
    winner_team_id: number | null;
    summary: string;
    sort: number;
    motm_id: string | null;
    motm_name: string | null;
    logo_id: string | null;
  }>(
    `select m.id, m.label, m.played_on::text as played_on, m.venue, m.status, m.team1_score, m.team2_score,
            m.winner_team_id, m.summary, m.sort, m.motm_id, m.logo_id, r.full_name as motm_name
     from matches m left join registrations r on r.id = m.motm_id and r.status <> 'withdrawn'
     where m.tournament_id = $1
     order by m.sort, m.created_at`,
    [await scope(tournamentId)],
  );
  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    playedOn: row.played_on ? String(row.played_on).slice(0, 10) : null,
    venue: row.venue,
    status: row.status,
    team1Score: row.team1_score,
    team2Score: row.team2_score,
    winnerTeamId: row.winner_team_id == null ? null : Number(row.winner_team_id),
    summary: row.summary,
    sort: Number(row.sort),
    motmId: row.motm_name ? row.motm_id : null,
    motmName: row.motm_name ?? "",
    logoId: row.logo_id,
  }));
});

export const getRegistrationCount = cache(async (tournamentId?: string): Promise<number> => {
  await connection();
  const rows = await sql<{ n: number | string }>(
    `select count(*)::int as n from registrations where tournament_id = $1 and status in ('registered', 'sold')`,
    [await scope(tournamentId)],
  );
  return Number(rows[0]?.n ?? 0);
});

export const getRoster = cache(async (tournamentId?: string): Promise<PublicPlayer[]> => {
  await connection();
  const rows = await sql<PlayerRow>(
    `select ${PLAYER_COLUMNS}
     from registrations
     where tournament_id = $1 and status in ('registered', 'sold')
     order by full_name`,
    [await scope(tournamentId)],
  );
  return rows.map(mapPublic);
});

type AdminRow = PlayerRow & {
  group_id: string | null;
  unsold_count: number | string;
  phone: string;
  email: string;
  area: string;
  notes: string;
  created_at: string | Date;
  rules_accepted_at: string | Date | null;
  contact_checked: boolean;
  edit_token: string | null;
};

const ADMIN_SELECT = `select ${PLAYER_COLUMNS}, group_id, unsold_count, phone, email, area, notes, created_at, rules_accepted_at, contact_checked, edit_token
  from registrations`;

function mapAdmin(row: AdminRow): AdminPlayer {
  return {
    ...mapPublic(row),
    photoV: row.photo_v == null ? null : Number(row.photo_v),
    groupId: row.group_id,
    unsoldCount: Number(row.unsold_count),
    phone: row.phone,
    email: row.email,
    area: row.area,
    notes: row.notes,
    createdOn: formatWhen(row.created_at),
    rulesAccepted: row.rules_accepted_at != null,
    contactChecked: row.contact_checked === true,
    editToken: row.edit_token ?? "",
  };
}

export async function getAdminPlayers(tournamentId?: string): Promise<AdminPlayer[]> {
  await connection();
  const rows = await sql<AdminRow>(`${ADMIN_SELECT} where tournament_id = $1 order by created_at`, [await scope(tournamentId)]);
  return rows.map(mapAdmin);
}

export async function getPlayerByToken(token: string): Promise<AdminPlayer | null> {
  await connection();
  const rows = await sql<AdminRow>(`${ADMIN_SELECT} where edit_token = $1`, [token]);
  return rows[0] ? mapAdmin(rows[0]) : null;
}

export async function getPlayerById(id: string): Promise<PublicPlayer | null> {
  await connection();
  const rows = await sql<PlayerRow>(
    `select ${PLAYER_COLUMNS} from registrations where id = $1 and status in ('registered', 'sold')`,
    [id],
  );
  return rows[0] ? mapPublic(rows[0]) : null;
}

function mapPublic(row: PlayerRow): PublicPlayer {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    fullName: row.full_name,
    role: row.role,
    batting: row.batting,
    battingOrder: row.batting_order,
    bowling: row.bowling,
    teamId: row.team_id == null ? null : Number(row.team_id),
    auctionPrice: row.auction_price == null ? null : Number(row.auction_price),
    status: row.status,
    photoV: row.photo_v == null || row.photo_hidden ? null : Number(row.photo_v),
    photoHidden: row.photo_hidden === true,
    isCaptain: row.is_captain === true,
    stats: {
      profile: row.ch_profile,
      matches: row.ch_matches == null ? null : Number(row.ch_matches),
      runs: row.ch_runs == null ? null : Number(row.ch_runs),
      highScore: row.ch_high_score,
      battingAvg: num(row.ch_bat_avg),
      strikeRate: num(row.ch_strike_rate),
      wickets: row.ch_wickets == null ? null : Number(row.ch_wickets),
      economy: num(row.ch_economy),
      bestBowling: row.ch_best_bowling,
    },
  };
}

export type HistoryItem = { id: number; at: string; action: string; detail: string; undoable: boolean };

export async function getHistory(limit = 80): Promise<HistoryItem[]> {
  await connection();
  const rows = await sql<{ id: number | string; at: string | Date; action: string; detail: string; undo: unknown }>(
    `select id, at, action, detail, undo from audit_log order by id desc limit $1`,
    [limit],
  );
  return rows.map((row) => ({
    id: Number(row.id),
    at: new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(row.at)),
    action: row.action,
    detail: row.detail,
    undoable: row.undo != null,
  }));
}

export type StatRow = {
  matchId: string;
  playerId: string;
  playerName: string;
  runs: number;
  balls: number;
  wickets: number;
  runsConceded: number;
  ballsBowled: number;
};

type StatSql = {
  match_id: string;
  registration_id: string;
  full_name: string;
  runs: number;
  balls: number;
  wickets: number;
  runs_conceded: number;
  balls_bowled: number;
};

function mapStat(row: StatSql): StatRow {
  return {
    matchId: row.match_id,
    playerId: row.registration_id,
    playerName: row.full_name,
    runs: Number(row.runs),
    balls: Number(row.balls),
    wickets: Number(row.wickets),
    runsConceded: Number(row.runs_conceded),
    ballsBowled: Number(row.balls_bowled),
  };
}

const STAT_SELECT = `select s.match_id, s.registration_id, r.full_name, s.runs, s.balls, s.wickets, s.runs_conceded, s.balls_bowled
  from match_stats s join registrations r on r.id = s.registration_id`;

export async function getAllMatchStats(tournamentId?: string): Promise<StatRow[]> {
  await connection();
  return (await sql<StatSql>(`${STAT_SELECT} where r.tournament_id = $1 order by r.full_name`, [await scope(tournamentId)])).map(mapStat);
}

export async function getPlayerMatchStats(playerId: string): Promise<(StatRow & { matchLabel: string })[]> {
  await connection();
  const rows = await sql<StatSql & { label: string }>(
    `${STAT_SELECT.replace("select s.match_id,", "select m.label, s.match_id,")} join matches m on m.id = s.match_id
     where s.registration_id = $1 order by m.sort, m.created_at`,
    [playerId],
  );
  return rows.map((row) => ({ ...mapStat(row), matchLabel: row.label }));
}

export type Leader = {
  player: PublicPlayer;
  runs: number;
  balls: number;
  wickets: number;
  conceded: number;
  ballsBowled: number;
  matches: number;
};

export const getLeaders = cache(async (tournamentId?: string): Promise<Leader[]> => {
  await connection();
  const rows = await sql<{
    registration_id: string;
    runs: number | string;
    balls: number | string;
    wickets: number | string;
    conceded: number | string;
    bowled: number | string;
    matches: number | string;
  }>(
    `select registration_id, sum(runs) as runs, sum(balls) as balls, sum(wickets) as wickets,
            sum(runs_conceded) as conceded, sum(balls_bowled) as bowled, count(*) as matches
     from match_stats group by registration_id`,
  );
  if (rows.length === 0) return [];
  const roster = await getRoster(tournamentId);
  const byId = new Map(roster.map((player) => [player.id, player]));
  const leaders: Leader[] = [];
  for (const row of rows) {
    const player = byId.get(row.registration_id);
    if (!player) continue;
    leaders.push({
      player,
      runs: Number(row.runs),
      balls: Number(row.balls),
      wickets: Number(row.wickets),
      conceded: Number(row.conceded),
      ballsBowled: Number(row.bowled),
      matches: Number(row.matches),
    });
  }
  return leaders;
});

export function oversText(balls: number): string {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

export type MediaItem = { id: string; kind: "gallery" | "sponsor"; title: string; link: string; sort: number; published: boolean };

export async function getMedia(kind: "gallery" | "sponsor", includeHidden = false, tournamentId?: string): Promise<MediaItem[]> {
  await connection();
  const rows = await (includeHidden ? sql : sqlCached)<{ id: string; kind: "gallery" | "sponsor"; title: string; link: string; sort: number; published: boolean }>(
    `select id, kind, title, link, sort, published from media
     where tournament_id = $3 and kind = $1 and ($2 or published) order by sort, created_at`,
    [kind, includeHidden, await scope(tournamentId)],
  );
  return rows.map((row) => ({ ...row, sort: Number(row.sort) }));
}

export type AuctionGroup = { id: string; name: string; sort: number; members: number; waiting: number };

export async function getAuctionGroups(tournamentId?: string): Promise<AuctionGroup[]> {
  await connection();
  const rows = await sql<{ id: string; name: string; sort: number; members: number | string; waiting: number | string }>(
    `select g.id, g.name, g.sort,
            count(r.id) filter (where r.status <> 'withdrawn')::int as members,
            count(r.id) filter (where r.status = 'registered')::int as waiting
     from auction_groups g left join registrations r on r.group_id = g.id
     where g.tournament_id = $1
     group by g.id order by g.sort, g.created_at`,
    [await scope(tournamentId)],
  );
  return rows.map((row) => ({ id: row.id, name: row.name, sort: Number(row.sort), members: Number(row.members), waiting: Number(row.waiting) }));
}

export type Board = {
  auction: { id: string; name: string } | null;
  group: { id: string; name: string } | null;
  player: PublicPlayer | null;
  bid: number;
  timer: { remainingMs: number; totalMs: number } | null;
  timerSeconds: number;
  bidSteps: string;
  sides: { id: number; name: string; logoId: string | null; players: PublicPlayer[]; spent: number }[];
};

export async function getBoard(tournamentId?: string): Promise<Board> {
  await connection();
  const tid = await scope(tournamentId);
  const [auction, settings, series, roster] = await Promise.all([
    liveAuction(tid),
    sql<{ key: string; value: string }>(`select key, value from tournament_settings where tournament_id = $1 and key in ('bid_timer_seconds', 'bid_steps')`, [tid]),
    getSeries(tid),
    getRoster(tid),
  ]);
  const playerId = auction?.blockPlayer ?? "";
  const bid = auction?.blockBid ?? 0;
  const timerEnd = auction?.timerEnd ?? 0;
  const timerRaw = settings.find((row) => row.key === "bid_timer_seconds")?.value ?? "";
  const bidSteps = settings.find((row) => row.key === "bid_steps")?.value || DEFAULT_BID_STEPS;
  const timerSeconds = timerRaw === "" ? 30 : Math.min(300, Math.max(0, Number(timerRaw) || 0));
  const player = playerId ? (roster.find((item) => item.id === playerId) ?? (await getPlayerById(playerId))) : null;
  const groupRows = playerId
    ? await sql<{ id: string; name: string }>(
        `select g.id, g.name from registrations r join auction_groups g on g.id = r.group_id where r.id = $1`,
        [playerId],
      )
    : [];
  return {
    auction: auction ? { id: auction.id, name: auction.name } : null,
    group: groupRows[0] ?? null,
    player,
    bid,
    timer: player && timerEnd > 0 ? { remainingMs: timerEnd - Date.now(), totalMs: Math.max(timerSeconds, 1) * 1000 } : null,
    timerSeconds,
    bidSteps,
    sides: series.sides.map((side) => {
      const players = roster.filter((item) => item.teamId === side.id && item.status === "sold");
      return { id: side.id, name: side.name, logoId: side.logoId, players, spent: players.reduce((sum, item) => sum + (item.auctionPrice ?? 0), 0) };
    }),
  };
}

export type TournamentSummary = { id: string; name: string; live: boolean; players: number; matches: number; createdOn: string };

export async function getTournaments(): Promise<TournamentSummary[]> {
  await connection();
  const [live, rows] = await Promise.all([
    liveTournamentId(),
    sql<{ id: string; name: string; created_at: string | Date; players: number | string; matches: number | string }>(
      `select t.id, t.name, t.created_at,
              (select count(*) from registrations r where r.tournament_id = t.id and r.status <> 'withdrawn')::int as players,
              (select count(*) from matches m where m.tournament_id = t.id)::int as matches
       from tournaments t order by t.created_at`,
    ),
  ]);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    live: row.id === live,
    players: Number(row.players),
    matches: Number(row.matches),
    createdOn: formatWhen(row.created_at),
  }));
}

export type AuctionSummary = { id: string; name: string; live: boolean; sold: number; spent: number; createdOn: string };

export async function getAuctions(tournamentId?: string): Promise<AuctionSummary[]> {
  await connection();
  const tid = await scope(tournamentId);
  const [live, rows] = await Promise.all([
    liveAuction(tid),
    sql<{ id: string; name: string; created_at: string | Date; sold: number | string; spent: number | string }>(
      `select a.id, a.name, a.created_at,
              count(r.id) filter (where r.status = 'sold')::int as sold,
              coalesce(sum(r.auction_price) filter (where r.status = 'sold'), 0)::int as spent
       from auctions a left join registrations r on r.auction_id = a.id
       where a.tournament_id = $1
       group by a.id order by a.created_at`,
      [tid],
    ),
  ]);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    live: row.id === live?.id,
    sold: Number(row.sold),
    spent: Number(row.spent),
    createdOn: formatWhen(row.created_at),
  }));
}

export type AuctionMarks = {
  topId: string | null;
  topAmount: number;
  topLive: boolean;
  liveId: string | null;
  liveBid: number;
};

export const getAuctionMarks = cache(async (tournamentId?: string): Promise<AuctionMarks> => {
  await connection();
  const tid = await scope(tournamentId);
  const auction = await liveAuction(tid);
  const [base, top] = await Promise.all([
    sqlCached<{ value: string }>(`select value from tournament_settings where tournament_id = $1 and key = 'base_price'`, [tid]),
    sql<{ id: string; auction_price: number }>(
      `select r.id, r.auction_price from registrations r
       where r.status = 'sold' and r.auction_price is not null
         and r.auction_id = $1
       order by r.auction_price desc,
         (select max(b.id) from auction_bids b where b.registration_id = r.id and b.kind = 'sold') asc nulls last
       limit 1`,
      [auction?.id ?? ""],
    ),
  ]);
  const basePrice = Math.max(1, Number(base[0]?.value) || 500);
  const liveId = auction?.blockPlayer || null;
  const liveBid = liveId ? Math.max(auction?.blockBid ?? 0, basePrice) : 0;
  const soldTop = top[0] ? Number(top[0].auction_price) : 0;
  const liveLeads = liveId !== null && liveBid > basePrice && liveBid > soldTop;
  return {
    topId: liveLeads ? liveId : (top[0]?.id ?? null),
    topAmount: liveLeads ? liveBid : soldTop,
    topLive: liveLeads,
    liveId,
    liveBid,
  };
});

export type LiveEvent = {
  v: string;
  event: { id: number; kind: "sold" | "unsold"; playerId: string; name: string; photoV: number | null; price: number; groupId: number | null; groupName: string; ageSeconds: number } | null;
};

export async function getLiveEvent(): Promise<LiveEvent> {
  const tid = await liveTournamentId();
  const [auction, finger, last] = await Promise.all([
    liveAuction(tid),
    sql<{ bids: string; n: string; total: string }>(
      `select (select coalesce(max(b.id), 0) from auction_bids b join auctions a on a.id = b.auction_id where a.tournament_id = $1)::text as bids,
              (select count(*) from registrations where tournament_id = $1 and status = 'sold')::text as n,
              (select coalesce(sum(auction_price), 0) from registrations where tournament_id = $1 and status = 'sold')::text as total`,
      [tid],
    ),
    sql<{ id: number | string; kind: "sold" | "unsold"; amount: number; team_id: number | null; registration_id: string; age: number | string }>(
      `select id, kind, amount, team_id, registration_id, extract(epoch from now() - at)::int as age
       from auction_bids where kind in ('sold', 'unsold') and auction_id in (select id from auctions where tournament_id = $1)
       order by id desc limit 1`,
      [tid],
    ),
  ]);
  const v = [tid, auction?.id ?? "", auction?.blockPlayer ?? "", auction?.blockBid ?? 0, auction?.timerEnd ?? 0, finger[0]?.bids, finger[0]?.n, finger[0]?.total].join(":");
  const row = last[0];
  if (!row) return { v, event: null };
  const [player, teams] = await Promise.all([
    getPlayerById(row.registration_id),
    sql<{ id: number; name: string }>(`select id, name from teams where tournament_id = $1`, [tid]),
  ]);
  if (!player) return { v, event: null };
  const groupId = row.team_id == null ? null : Number(row.team_id);
  return {
    v,
    event: {
      id: Number(row.id),
      kind: row.kind,
      playerId: player.id,
      name: player.fullName,
      photoV: player.photoV,
      price: Number(row.amount),
      groupId,
      groupName: teams.find((team) => Number(team.id) === groupId)?.name ?? "",
      ageSeconds: Number(row.age),
    },
  };
}

export type BidItem = { id: number; at: string; playerName: string; kind: string; amount: number; groupName: string };

export async function getBids(limit = 60, tournamentId?: string): Promise<BidItem[]> {
  await connection();
  const auction = await liveAuction(await scope(tournamentId));
  const rows = await sql<{
    id: number | string;
    at: string | Date;
    full_name: string;
    kind: string;
    amount: number;
    group_name: string | null;
  }>(
    `select b.id, b.at, r.full_name, b.kind, b.amount, t.name as group_name
     from auction_bids b join registrations r on r.id = b.registration_id
       left join teams t on t.id = b.team_id and t.tournament_id = r.tournament_id
     where b.auction_id = $2
     order by b.id desc limit $1`,
    [limit, auction?.id ?? ""],
  );
  return rows.map((row) => ({
    id: Number(row.id),
    at: new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", second: "2-digit" }).format(new Date(row.at)),
    playerName: row.full_name,
    kind: row.kind,
    amount: Number(row.amount),
    groupName: row.group_name ?? "",
  }));
}

export type CspLine = { label: string; amount: number; at: string | null };
export type CspStatement = { balance: number; earned: number; lines: CspLine[] };
export type CspPerson = { phone: string; name: string; balance: number; earned: number; tournaments: number };

const CSP_EARNED = `select phone, coalesce(sum(auction_price), 0)::int as earned, count(*)::int as n from registrations where status = 'sold' and auction_price is not null group by phone`;
const CSP_ENTRIES = `select phone, coalesce(sum(amount), 0)::int as adjusted from csp_entries group by phone`;

export async function getCspStatement(phone: string): Promise<CspStatement> {
  await connection();
  const [sales, entries] = await Promise.all([
    sql<{ price: number | string; tournament: string; auction: string | null }>(
      `select r.auction_price as price, t.name as tournament, a.name as auction
       from registrations r join tournaments t on t.id = r.tournament_id left join auctions a on a.id = r.auction_id
       where r.phone = $1 and r.status = 'sold' and r.auction_price is not null
       order by t.created_at, r.created_at`,
      [phone],
    ),
    sql<{ amount: number | string; kind: string; note: string; at: Date | string }>(
      `select amount, kind, note, created_at as at from csp_entries where phone = $1 order by created_at, id`,
      [phone],
    ),
  ]);
  const lines: CspLine[] = [
    ...sales.map((row) => ({ label: `Earned in ${row.tournament}${row.auction ? ` (${row.auction})` : ""}`, amount: Number(row.price), at: null })),
    ...entries.map((row) => ({
      label: `${row.kind === "used" ? "Used" : row.kind === "cleared" ? "Cleared" : "Added by the desk"}${row.note ? `: ${row.note}` : ""}`,
      amount: Number(row.amount),
      at: new Date(row.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }),
    })),
  ];
  const earned = sales.reduce((sum, row) => sum + Number(row.price), 0);
  return { balance: lines.reduce((sum, line) => sum + line.amount, 0), earned, lines };
}

export async function getCspBalanceOf(registrationId: string): Promise<number | null> {
  await connection();
  const rows = await sql<{ balance: number | string }>(
    `select (coalesce((select sum(auction_price) from registrations x where x.phone = r.phone and x.status = 'sold'), 0)
           + coalesce((select sum(amount) from csp_entries e where e.phone = r.phone), 0))::int as balance
     from registrations r where r.id = $1`,
    [registrationId],
  );
  return rows[0] ? Number(rows[0].balance) : null;
}

export async function getCspPeople(): Promise<CspPerson[]> {
  await connection();
  const rows = await sql<{ phone: string; name: string; earned: number | string; adjusted: number | string; n: number | string }>(
    `with people as (select phone from registrations union select phone from csp_entries),
          names as (select distinct on (phone) phone, full_name from registrations order by phone, created_at desc),
          earned as (${CSP_EARNED}),
          entries as (${CSP_ENTRIES})
     select p.phone, coalesce(n.full_name, 'Unknown player') as name, coalesce(e.earned, 0) as earned,
            coalesce(a.adjusted, 0) as adjusted, coalesce(e.n, 0) as n
     from people p left join names n on n.phone = p.phone left join earned e on e.phone = p.phone left join entries a on a.phone = p.phone
     order by (coalesce(e.earned, 0) + coalesce(a.adjusted, 0)) desc, name`,
  );
  return rows.map((row) => ({
    phone: row.phone,
    name: row.name,
    earned: Number(row.earned),
    balance: Number(row.earned) + Number(row.adjusted),
    tournaments: Number(row.n),
  }));
}

export async function getCspStatementFor(registrationId: string): Promise<CspStatement> {
  const rows = await sql<{ phone: string }>(`select phone from registrations where id = $1`, [registrationId]);
  return rows[0] ? getCspStatement(rows[0].phone) : { balance: 0, earned: 0, lines: [] };
}

export type Theme = { id: string; primary: string; tagline: string; heroImageId: string | null; logoImageId: string | null; useAssets: boolean };

export const getTheme = cache(async (tournamentId?: string): Promise<Theme> => {
  await connection();
  const id = await scope(tournamentId);
  const [rows, images] = await Promise.all([
    sqlCached<{ key: string; value: string }>(`select key, value from tournament_settings where tournament_id = $1 and key in ('theme', 'theme_primary', 'tagline', 'theme_assets')`, [id]),
    sqlCached<{ id: string; kind: string }>(`select id, kind from media where tournament_id = $1 and kind in ('hero', 'logo') and published order by created_at desc`, [id]),
  ]);
  const pick = (key: string) => rows.find((row) => row.key === key)?.value ?? "";
  const themeId = pick("theme") || "classic";
  const assets = pick("theme_assets") === "true" ? themeById(themeId).assets : undefined;
  return {
    id: themeId,
    primary: pick("theme_primary"),
    tagline: pick("tagline"),
    heroImageId: images.find((row) => row.kind === "hero")?.id ?? null,
    logoImageId: images.find((row) => row.kind === "logo")?.id ?? assets?.logo ?? null,
    useAssets: assets != null,
  };
});
