import "server-only";

import { cache } from "react";
import { connection } from "next/server";
import { sql } from "@/lib/db";
import { formatWhen, seriesSummary } from "@/lib/content";

export type Settings = {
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

const PLAYER_COLUMNS = `id, full_name, role, batting, batting_order, bowling, team_id, auction_price, status,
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

export const getSettings = cache(async (): Promise<Settings> => {
  await connection();
  const rows = await sql<{ key: string; value: string }>(`select key, value from settings`);
  const registrationSwitch = flag(rows.find((row) => row.key === "registration_open")?.value, true);
  const registrationDeadline = text(rows, "registration_deadline", "");
  const closesAt = deadlineTime(registrationDeadline);
  return {
    clubName: text(rows, "club_name", "Classic Strikers"),
    tagline: text(rows, "tagline", "One club. Two groups. Most wins takes the tournament."),
    seasonName: text(rows, "season_name", "Club tournament"),
    registrationOpen: registrationSwitch && (closesAt === null || Date.now() < closesAt),
    registrationSwitch,
    auctionOpen: flag(rows.find((row) => row.key === "auction_open")?.value, false),
    rosterPublic: flag(rows.find((row) => row.key === "roster_public")?.value, true),
    basePrice: Math.max(1, Number(text(rows, "base_price", "50")) || 50),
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

export const getBlocks = cache(async (): Promise<BlockMap> => {
  await connection();
  const rows = await sql<{ slot: string; title: string; body: string }>(
    `select slot, title, body from blocks order by sort`,
  );
  const map: BlockMap = {};
  for (const row of rows) map[row.slot] = { title: row.title, body: row.body };
  return map;
});

export function block(map: BlockMap, slot: string, title: string, body: string): Block {
  return map[slot] ?? { title, body };
}

export const getSeries = cache(async (): Promise<Series> => {
  await connection();
  const teams = await sql<{ id: number; name: string; short_name: string; note: string }>(
    `select id, name, short_name, note from teams order by id`,
  );
  const winRows = await sql<{ winner_team_id: number; wins: number | string }>(
    `select winner_team_id, count(*)::int as wins
     from matches
     where status = 'completed' and winner_team_id is not null
     group by winner_team_id`,
  );
  const drawRows = await sql<{ draws: number | string }>(
    `select count(*)::int as draws from matches where status = 'completed' and winner_team_id is null`,
  );
  const playedRows = await sql<{ played: number | string }>(
    `select count(*)::int as played from matches where status = 'completed'`,
  );
  const wins = new Map(winRows.map((row) => [Number(row.winner_team_id), Number(row.wins)]));
  const sides = [1, 2].map((id) => {
    const team = teams.find((item) => Number(item.id) === id);
    return {
      id,
      name: team?.name ?? (id === 1 ? "Group A" : "Group B"),
      shortName: team?.short_name ?? String(id),
      note: team?.note ?? "",
      wins: wins.get(id) ?? 0,
    };
  }) as [Side, Side];
  const draws = Number(drawRows[0]?.draws ?? 0);
  const played = Number(playedRows[0]?.played ?? 0);
  let tiebreak: Series["tiebreak"] = null;
  if (sides[0].wins === sides[1].wins) {
    const setting = await sql<{ value: string }>(`select value from settings where key = 'tiebreak'`);
    if (setting[0]?.value === "true") {
      const rows = await sql<{ team_id: number; points: number | string }>(
        `select r.team_id, sum(s.runs + 25 * s.wickets) as points
         from match_stats s join registrations r on r.id = s.registration_id
         where r.team_id is not null group by r.team_id`,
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
  return sql<NavPage>(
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

export const getNews = cache(async (onlyPublished: boolean): Promise<NewsItem[]> => {
  await connection();
  const rows = await sql<{
    id: string;
    title: string;
    body: string;
    published: boolean;
    created_at: string | Date;
  }>(
    onlyPublished
      ? `select id, title, body, published, created_at from updates where published = true order by created_at desc`
      : `select id, title, body, published, created_at from updates order by created_at desc`,
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    published: Boolean(row.published),
    createdOn: formatWhen(row.created_at),
  }));
});

export const getMatches = cache(async (): Promise<MatchItem[]> => {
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
  }>(
    `select m.id, m.label, m.played_on::text as played_on, m.venue, m.status, m.team1_score, m.team2_score,
            m.winner_team_id, m.summary, m.sort, m.motm_id, r.full_name as motm_name
     from matches m left join registrations r on r.id = m.motm_id and r.status <> 'withdrawn'
     order by m.sort, m.created_at`,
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
  }));
});

export const getRegistrationCount = cache(async (): Promise<number> => {
  await connection();
  const rows = await sql<{ n: number | string }>(
    `select count(*)::int as n from registrations where status in ('registered', 'sold')`,
  );
  return Number(rows[0]?.n ?? 0);
});

export const getRoster = cache(async (): Promise<PublicPlayer[]> => {
  await connection();
  const rows = await sql<PlayerRow>(
    `select ${PLAYER_COLUMNS}
     from registrations
     where status in ('registered', 'sold')
     order by full_name`,
  );
  return rows.map(mapPublic);
});

type AdminRow = PlayerRow & {
  phone: string;
  email: string;
  area: string;
  notes: string;
  created_at: string | Date;
  rules_accepted_at: string | Date | null;
  contact_checked: boolean;
  edit_token: string | null;
};

const ADMIN_SELECT = `select ${PLAYER_COLUMNS}, phone, email, area, notes, created_at, rules_accepted_at, contact_checked, edit_token
  from registrations`;

function mapAdmin(row: AdminRow): AdminPlayer {
  return {
    ...mapPublic(row),
    photoV: row.photo_v == null ? null : Number(row.photo_v),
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

export async function getAdminPlayers(): Promise<AdminPlayer[]> {
  await connection();
  const rows = await sql<AdminRow>(`${ADMIN_SELECT} order by created_at`);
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

export async function getAllMatchStats(): Promise<StatRow[]> {
  await connection();
  return (await sql<StatSql>(`${STAT_SELECT} order by r.full_name`)).map(mapStat);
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

export const getLeaders = cache(async (): Promise<Leader[]> => {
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
  const roster = await getRoster();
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

export async function getMedia(kind: "gallery" | "sponsor", includeHidden = false): Promise<MediaItem[]> {
  await connection();
  const rows = await sql<{ id: string; kind: "gallery" | "sponsor"; title: string; link: string; sort: number; published: boolean }>(
    `select id, kind, title, link, sort, published from media
     where kind = $1 and ($2 or published) order by sort, created_at`,
    [kind, includeHidden],
  );
  return rows.map((row) => ({ ...row, sort: Number(row.sort) }));
}

export type Board = {
  player: PublicPlayer | null;
  bid: number;
  timer: { remainingMs: number; totalMs: number } | null;
  timerSeconds: number;
  sides: { id: number; name: string; players: PublicPlayer[]; spent: number }[];
  lastSold: { player: PublicPlayer; groupId: number | null; groupName: string; price: number } | null;
};

export async function getBoard(): Promise<Board> {
  await connection();
  const [settings, series, roster, recent] = await Promise.all([
    sql<{ key: string; value: string }>(`select key, value from settings where key in ('block_player', 'block_bid', 'block_timer_end', 'bid_timer_seconds')`),
    getSeries(),
    getRoster(),
    sql<{ registration_id: string; amount: number; team_id: number | null }>(
      `select registration_id, amount, team_id from auction_bids
       where kind = 'sold' and at > now() - interval '15 seconds' order by id desc limit 1`,
    ),
  ]);
  const playerId = settings.find((row) => row.key === "block_player")?.value ?? "";
  const bid = Number(settings.find((row) => row.key === "block_bid")?.value) || 0;
  const timerEnd = Number(settings.find((row) => row.key === "block_timer_end")?.value) || 0;
  const timerRaw = settings.find((row) => row.key === "bid_timer_seconds")?.value ?? "";
  const timerSeconds = timerRaw === "" ? 30 : Math.min(300, Math.max(0, Number(timerRaw) || 0));
  const player = playerId ? (roster.find((item) => item.id === playerId) ?? (await getPlayerById(playerId))) : null;
  const sold = !player && recent[0] ? roster.find((item) => item.id === recent[0].registration_id) : undefined;
  const groupId = recent[0]?.team_id == null ? null : Number(recent[0].team_id);
  return {
    player,
    bid,
    timer: player && timerEnd > 0 ? { remainingMs: timerEnd - Date.now(), totalMs: Math.max(timerSeconds, 1) * 1000 } : null,
    timerSeconds,
    sides: series.sides.map((side) => {
      const players = roster.filter((item) => item.teamId === side.id && item.status === "sold");
      return { id: side.id, name: side.name, players, spent: players.reduce((sum, item) => sum + (item.auctionPrice ?? 0), 0) };
    }),
    lastSold:
      sold && recent[0]
        ? {
            player: sold,
            groupId,
            groupName: series.sides.find((side) => side.id === groupId)?.name ?? "",
            price: Number(recent[0].amount),
          }
        : null,
  };
}

export type BidItem = { id: number; at: string; playerName: string; kind: string; amount: number; groupName: string };

export async function getBids(limit = 60): Promise<BidItem[]> {
  await connection();
  const rows = await sql<{
    id: number | string;
    at: string | Date;
    full_name: string;
    kind: string;
    amount: number;
    group_name: string | null;
  }>(
    `select b.id, b.at, r.full_name, b.kind, b.amount, t.name as group_name
     from auction_bids b join registrations r on r.id = b.registration_id left join teams t on t.id = b.team_id
     order by b.id desc limit $1`,
    [limit],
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
