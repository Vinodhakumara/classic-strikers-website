import Link from "next/link";
import { BadgeCheck, Download, Search } from "lucide-react";
import { selectClass } from "@/components/field";
import { PlayerFields } from "@/components/player-fields";
import { PlayerPhoto } from "@/components/player-photo";
import { Stats } from "@/components/player-card";
import { Linkified } from "@/components/linkified";
import { SelectAll } from "@/components/desk/select-all";
import { Button } from "@/components/ui/button";
import { ROLES, csp } from "@/lib/content";
import type { AdminPlayer, AuctionGroup, Series } from "@/lib/data";

export const PAGE_SIZE = 20;

export type PlayerQuery = { q: string; role: string; status: string; group: string; pool: string; page: number };

export function readQuery(params: Record<string, string | string[] | undefined>): PlayerQuery {
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim() : "");
  return {
    q: one("q").slice(0, 60),
    role: one("role"),
    status: one("status"),
    group: one("group"),
    pool: one("pool"),
    page: Math.max(1, Number(one("page")) || 1),
  };
}

function matches(player: AdminPlayer, query: PlayerQuery): boolean {
  const q = query.q.toLowerCase();
  if (q && !`${player.fullName} ${player.phone} ${player.email} ${player.area}`.toLowerCase().includes(q)) return false;
  if (query.role && player.role !== query.role) return false;
  if (query.status && player.status !== query.status) return false;
  if (query.group === "none" && player.teamId != null) return false;
  if ((query.group === "1" || query.group === "2") && player.teamId !== Number(query.group)) return false;
  if (query.pool === "none" && player.groupId != null) return false;
  if (query.pool && query.pool !== "none" && player.groupId !== query.pool) return false;
  return true;
}

function pageHref(query: PlayerQuery, page: number): string {
  const params = new URLSearchParams({ tab: "players" });
  for (const key of ["q", "role", "status", "group", "pool"] as const) if (query[key]) params.set(key, query[key]);
  if (page > 1) params.set("page", String(page));
  return `/desk?${params.toString()}`;
}

export function PlayersTab({
  players,
  groups,
  series,
  basePrice,
  query,
}: {
  players: AdminPlayer[];
  groups: AuctionGroup[];
  series: Series;
  basePrice: number;
  query: PlayerQuery;
}) {
  const filtered = players.filter((player) => matches(player, query));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const shown = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="grid gap-4">
      <details className="border border-foreground/15 bg-card p-4">
        <summary className="cursor-pointer font-medium">Import players from a spreadsheet</summary>
        <form action="/api/desk/import" method="post" encType="multipart/form-data" className="mt-3 grid gap-3">
          <p className="text-sm text-muted-foreground">
            Save the sheet as CSV (Excel or Google Sheets: File, Save as, CSV) or paste the rows below. The first row must name the columns: Name, Phone and Email are needed; Role, Batting, Batting order, Bowling, Area and Notes are optional. Players who are already registered, or whose phone or email is not valid, are skipped. Imported players have no photo until they add one from their own link.
          </p>
          <input type="file" name="file" accept=".csv,.tsv,.txt,text/csv" className="text-sm" />
          <textarea name="text" rows={4} placeholder={"Name,Phone,Email,Role\nArjun Mehta,9847261058,arjun@gmail.com,Batter"} className="border border-foreground/30 bg-background px-3 py-2 text-sm" />
          <Button type="submit" className="h-10 w-fit">
            Import players
          </Button>
        </form>
      </details>
      <form method="get" action="/desk" className="grid gap-3 border border-foreground/15 bg-card p-4 md:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] md:items-end">
        <input type="hidden" name="tab" value="players" />
        <label className="grid gap-1 text-xs">
          Search name, phone, email or area
          <input name="q" defaultValue={query.q} className={selectClass} placeholder="Search players" />
        </label>
        <label className="grid gap-1 text-xs">
          Role
          <select name="role" defaultValue={query.role} className={selectClass}>
            <option value="">All roles</option>
            {ROLES.map((role) => (
              <option key={role}>{role}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Status
          <select name="status" defaultValue={query.status} className={selectClass}>
            <option value="">Any status</option>
            <option value="registered">In the pool</option>
            <option value="waitlist">Waiting list</option>
            <option value="sold">Placed</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Auction group
          <select name="pool" defaultValue={query.pool} className={selectClass}>
            <option value="">Any auction group</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
            <option value="none">No auction group</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Team
          <select name="group" defaultValue={query.group} className={selectClass}>
            <option value="">Any team</option>
            {series.sides.map((side) => (
              <option key={side.id} value={side.id}>
                {side.name}
              </option>
            ))}
            <option value="none">No team yet</option>
          </select>
        </label>
        <Button type="submit" className="h-10 gap-2">
          <Search className="size-4" aria-hidden="true" /> Filter
        </Button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {filtered.length} of {players.length} players
        </p>
        {players.length > 0 ? (
        <a href="/api/desk/export" download className="inline-flex h-10 items-center gap-2 border border-foreground/25 bg-card px-4 text-sm font-medium hover:bg-muted">
          <Download className="size-4" aria-hidden="true" /> Download all as CSV
        </a>
        ) : null}
      </div>

      {players.length > 0 ? (
      <form id="bulk" action="/api/desk/bulk" method="post" className="flex flex-wrap items-end gap-3 border border-foreground/15 bg-card p-4">
        <label className="grid gap-1 text-xs">
          With the ticked players on this page
          <select name="bulk" className={`${selectClass} w-64`} defaultValue="check">
            <option value="check">Mark contact checked</option>
            <option value="hide_photo">Hide photo from the public</option>
            <option value="show_photo">Show photo again</option>
            <option value="promote">Take off the waiting list</option>
            <option value="withdraw">Withdraw</option>
            <option value="restore">Restore withdrawn</option>
            <option value="move_group">Move to the auction group chosen here</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Auction group (for the move)
          <select name="group_id" defaultValue="" className={`${selectClass} w-48`}>
            <option value="">No auction group</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" className="h-12 md:h-10">
          Apply
        </Button>
        <SelectAll form="bulk" />
      </form>
      ) : null}

      {shown.length === 0 ? <p className="font-serif text-lg">No players match.</p> : null}
      {shown.map((player) => (
        <article key={player.id} className="border border-foreground/15 bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <input type="checkbox" name="ids" value={player.id} form="bulk" aria-label={`Tick ${player.fullName}`} className="size-5 accent-primary" />
              <PlayerPhoto id={player.id} name={player.fullName} version={player.photoV} className="aspect-[4/5] w-14 shrink-0 text-lg" />
              <div>
                <h2 className="font-serif text-2xl">{player.fullName}</h2>
                {player.isCaptain ? <span className="mr-2 inline-block bg-[#d4a72c] px-1.5 text-xs font-semibold text-[#1c1412]">Captain</span> : null}
                {player.photoHidden ? <span className="mr-2 inline-block border border-destructive/50 px-1.5 text-xs text-destructive">Photo hidden</span> : null}
                {player.contactChecked ? (
                  <span className="inline-flex items-center gap-1 text-xs text-primary">
                    <BadgeCheck className="size-4" aria-hidden="true" /> Contact checked
                  </span>
                ) : null}
              </div>
            </div>
            <span className="text-xs tracking-[0.14em] uppercase">{player.status}</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {player.role} · {player.batting} · {player.battingOrder}
            {player.bowling ? ` · ${player.bowling}` : ""}
          </p>
          <div className="mt-2 text-sm">
            <Stats stats={player.stats} />
          </div>
          <p className="mt-2 text-sm">
            {player.phone} · {player.email}
            {player.area ? ` · ${player.area}` : ""}
            {player.createdOn ? ` · ${player.createdOn}` : ""}
            {player.rulesAccepted ? " · rules accepted" : ""}
          </p>
          {player.stats.profile ? (
            <p className="mt-2 text-sm">
              CricHeroes:{" "}
              <a href={player.stats.profile} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-4">
                {player.stats.profile}
              </a>
            </p>
          ) : null}
          {player.notes ? (
            <p className="mt-2 text-sm">
              <Linkified text={player.notes} />
            </p>
          ) : null}
          {player.teamId ? (
            <p className="mt-2 text-sm">
              On {series.sides.find((side) => side.id === player.teamId)?.name ?? "a group"}
              {player.auctionPrice != null ? ` · ${csp(player.auctionPrice)}` : ""}
            </p>
          ) : null}
          <form action="/api/desk/group" method="post" className="mt-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="intent" value="assign" />
            <input type="hidden" name="tab" value="players" />
            <input type="hidden" name="id" value={player.id} />
            <label className="grid gap-1 text-xs">
              Auction group
              <select name="group_id" defaultValue={player.groupId ?? ""} className={`${selectClass} w-44`}>
                <option value="">No auction group</option>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit" variant="outline" className="h-12 bg-card md:h-10">
              Save group
            </Button>
          </form>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            {player.status !== "withdrawn" ? (
              <form action="/api/desk/player" method="post" className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={player.id} />
                <input type="hidden" name="intent" value="sell" />
                <label className="grid gap-1 text-xs">
                  Team
                  <select name="team_id" defaultValue={String(player.teamId ?? series.sides[0].id)} className={`${selectClass} w-36`}>
                    {series.sides.map((side) => (
                      <option key={side.id} value={side.id}>
                        {side.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-xs">
                  Price (CSP)
                  <input name="price" inputMode="numeric" defaultValue={player.auctionPrice ?? basePrice} className={`${selectClass} w-28`} />
                </label>
                <Button type="submit" className="h-12 md:h-10">
                  Place
                </Button>
              </form>
            ) : null}
            {player.status === "sold" ? <Mini intent="release" id={player.id} label="Return to pool" /> : null}
            {player.status !== "withdrawn" ? <Mini intent="withdraw" id={player.id} label="Withdraw" /> : null}
            {player.status === "withdrawn" ? <Mini intent="restore" id={player.id} label="Restore" /> : null}
            {player.status === "waitlist" ? <Mini intent="promote" id={player.id} label="Take off waiting list" /> : null}
            <details className="w-full border border-foreground/10 px-3 py-2">
              <summary className="flex min-h-9 cursor-pointer items-center text-sm font-medium">More actions</summary>
              <div className="mt-2 flex flex-wrap gap-2">
                <Mini intent={player.photoHidden ? "show_photo" : "hide_photo"} id={player.id} label={player.photoHidden ? "Show photo" : "Hide photo"} />
                <Mini intent={player.isCaptain ? "uncaptain" : "captain"} id={player.id} label={player.isCaptain ? "Remove captain" : "Make captain"} />
                <Mini intent={player.contactChecked ? "uncheck" : "check"} id={player.id} label={player.contactChecked ? "Clear contact check" : "Mark contact checked"} />
                <details className="w-full border border-destructive/30 px-3 py-2">
                  <summary className="flex min-h-9 cursor-pointer items-center text-sm text-destructive">Delete this player…</summary>
                  <p className="mt-2 text-sm">This removes {player.fullName} and their photo for good. It cannot be undone.</p>
                  <div className="mt-2">
                    <Mini intent="remove" id={player.id} label="Yes, delete permanently" />
                  </div>
                </details>
              </div>
            </details>
          </div>
          {player.editToken ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Player&apos;s own edit link:{" "}
              <Link href={`/me/${player.editToken}`} className="inline-block py-2 font-mono break-all underline underline-offset-4">
                /me/{player.editToken}
              </Link>
            </p>
          ) : null}
          <details className="mt-3 border border-foreground/10 px-3 py-2">
            <summary className="cursor-pointer text-sm">Edit the entry</summary>
            <form action="/api/desk/player" method="post" encType="multipart/form-data" className="mt-3 grid gap-3">
              <input type="hidden" name="id" value={player.id} />
              <input type="hidden" name="intent" value="edit" />
              <PlayerFields prefix={player.id} player={player} />
              <Button type="submit" variant="outline" className="h-10 w-fit">
                Save entry
              </Button>
            </form>
          </details>
        </article>
      ))}

      {pages > 1 ? (
        <nav className="flex items-center justify-between gap-3" aria-label="Pages">
          {page > 1 ? (
            <Link href={pageHref(query, page - 1)} className="border border-foreground/25 bg-card px-4 py-2 text-sm">
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted-foreground">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={pageHref(query, page + 1)} className="border border-foreground/25 bg-card px-4 py-2 text-sm">
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}

function Mini({ intent, id, label }: { intent: string; id: string; label: string }) {
  return (
    <form action="/api/desk/player" method="post">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="intent" value={intent} />
      <Button type="submit" variant="outline" className="h-11 bg-card md:h-10">
        {label}
      </Button>
    </form>
  );
}
