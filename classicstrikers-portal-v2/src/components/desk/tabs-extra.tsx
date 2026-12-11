import { ImagePick } from "@/components/desk/image-pick";
import { EqualPanel } from "@/components/desk/equal-panel";
import { GroupsPanel } from "@/components/desk/groups-panel";
import { DatabaseBackup, Monitor, Undo2 } from "lucide-react";
import { selectClass, TextField } from "@/components/field";
import { PlayerPhoto } from "@/components/player-photo";
import { Stats } from "@/components/player-card";
import { LotTimer } from "@/components/lot-timer";
import { Button } from "@/components/ui/button";
import type { SocialPost } from "@/lib/social";
import { bidStepFor, csp } from "@/lib/content";
import { LowPurse } from "@/components/low-purse";
import { purseLow } from "@/lib/content";
import { oversText, type AdminPlayer, type AuctionGroup, type AuctionSummary, type TournamentSummary, type Board, type BidItem, type HistoryItem, type MediaItem, type Series, type Settings, type StatRow } from "@/lib/data";

export function AuctionTab({ board, pool, series, basePrice, bids, settings, auctions, groups, players }: { board: Board; pool: AdminPlayer[]; series: Series; basePrice: number; bids: BidItem[]; settings: Settings; auctions: AuctionSummary[]; groups: AuctionGroup[]; players: AdminPlayer[] }) {
  const current = board.player;
  const bid = Math.max(board.bid, basePrice);
  const canUndo = current != null && bids.find((item) => item.playerName === current.fullName)?.kind === "bid";
  return (
    <div className="grid gap-6">
      <section className="grid gap-4 border-2 border-foreground bg-card p-4" aria-label="Auctions">
        <div>
          <h2 className="font-serif text-2xl">Auctions</h2>
          <p className="text-sm text-muted-foreground">
            You can keep several auctions, for example one per round. Only the live one is shown on the board and the website, and the controls below act on it. Switching keeps each auction&apos;s player on the block and bids as they were.
          </p>
        </div>
        <ul className="grid gap-3">
          {auctions.map((item) => (
            <li key={item.id} className={`grid gap-3 border-2 p-3 md:grid-cols-[1fr_auto] md:items-center ${item.live ? "border-[#c0392b] bg-[#c0392b]/5" : "border-foreground/15"}`}>
              <div className="grid gap-2">
                <form action="/api/desk/auction" method="post" className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="intent" value="auction_rename" />
                  <input type="hidden" name="auction_id" value={item.id} />
                  <label className="grid gap-1 text-xs">
                    Name
                    <input name="name" defaultValue={item.name} maxLength={60} className={`${selectClass} w-56`} />
                  </label>
                  <Button type="submit" variant="outline" className="h-10 bg-card">
                    Rename
                  </Button>
                  {item.live ? <span className="inline-flex h-10 items-center bg-[#c0392b] px-3 font-display text-sm tracking-[0.16em] text-white uppercase">Live now</span> : null}
                </form>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {item.sold} sold · {csp(item.spent)} · created {item.createdOn}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!item.live ? (
                  <form action="/api/desk/auction" method="post">
                    <input type="hidden" name="intent" value="auction_live" />
                    <input type="hidden" name="auction_id" value={item.id} />
                    <Button type="submit" className="h-11">
                      Make this live
                    </Button>
                  </form>
                ) : null}
                {!item.live && item.sold === 0 ? (
                  <form action="/api/desk/auction" method="post">
                    <input type="hidden" name="intent" value="auction_remove" />
                    <input type="hidden" name="auction_id" value={item.id} />
                    <Button type="submit" variant="outline" className="h-11 bg-card">
                      Remove
                    </Button>
                  </form>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        <form action="/api/desk/auction" method="post" className="flex flex-wrap items-end gap-3 border-t border-foreground/15 pt-4">
          <input type="hidden" name="intent" value="auction_create" />
          <label className="grid gap-1 text-sm">
            New auction name
            <input name="name" required minLength={2} maxLength={60} placeholder="Auction 2" className={`${selectClass} w-56`} />
          </label>
          <label className="flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" name="go_live" className="size-5" /> Make it live now
          </label>
          <Button type="submit" className="h-11">
            Create auction
          </Button>
        </form>
      </section>

      <GroupsPanel groups={groups} players={players} />

      <EqualPanel board={board} pool={pool} settings={settings} onBlock={current != null} />

      <p className="border-l-4 border-[#c0392b] bg-card px-4 py-3 font-serif text-lg">
        Now running: <strong>{board.auction?.name ?? "No auction"}</strong>
      </p>

      <section className="flex flex-wrap items-center justify-between gap-3 border border-foreground/15 bg-card p-4">
        <p className="max-w-xl font-serif text-lg">
          Put one player at a time on the block. Everyone watching the board screen sees them, the current bid and the squads update live.
        </p>
        <a href="/board" target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-2 bg-primary px-4 text-sm font-semibold text-primary-foreground">
          <Monitor className="size-4" aria-hidden="true" /> Open the board screen
        </a>
      </section>

      <form action="/api/desk/auction" method="post" className="flex flex-wrap items-end gap-3 border border-foreground/15 bg-card p-4">
        <input type="hidden" name="intent" value="timer_seconds" />
        <label className="grid gap-1 text-sm">
          Bid timer for each player (seconds, 0 turns it off)
          <input name="seconds" inputMode="numeric" defaultValue={board.timerSeconds} className={`${selectClass} w-32`} />
        </label>
        <Button type="submit" variant="outline" className="h-12 bg-card md:h-10">
          Save timer
        </Button>
        <p className="w-full text-xs text-muted-foreground">
          The timer starts when a player goes on the block and restarts on every new bid. It is shown on the board screen. It never sells a player by itself, the desk decides.
        </p>
      </form>

      <form action="/api/desk/auction" method="post" className="flex flex-wrap items-end gap-3 border border-foreground/15 bg-card p-4">
        <input type="hidden" name="intent" value="bid_steps" />
        <label className="grid gap-1 text-sm">
          Bid steps (how much each quick bid button adds)
          <input name="steps" defaultValue={board.bidSteps} className={`${selectClass} w-64`} />
        </label>
        <Button type="submit" variant="outline" className="h-12 bg-card md:h-10">
          Save steps
        </Button>
        <p className="w-full text-xs text-muted-foreground">
          Example: 1000:50,5000:100,*:250 adds 50 CSP while the bid is under 1000, 100 under 5000 and 250 above. The three quick buttons add one, two and five steps.
        </p>
      </form>

      {current ? (
        <section className="grid gap-5 border border-foreground bg-card p-4 md:grid-cols-[10rem_1fr]">
          <PlayerPhoto id={current.id} name={current.fullName} version={current.photoV} className="aspect-[4/5] w-40" />
          <div className="grid content-start gap-4">
            <div>
              <h2 className="font-serif text-3xl">{current.fullName}</h2>
              {board.group ? <span className="mt-1 inline-block bg-foreground px-2 py-0.5 text-xs font-semibold tracking-[0.12em] text-background uppercase">{board.group.name}</span> : null}
              <p className="text-sm text-muted-foreground">
                {current.role} · {current.batting} bat · {current.battingOrder}
              </p>
              <div className="mt-2">
                <Stats stats={current.stats} />
              </div>
            </div>
            <p className="font-display text-5xl text-primary">{csp(bid)}</p>
            {board.timer ? (
              <div className="grid gap-3 border border-foreground/15 bg-background p-3">
                <LotTimer remainingMs={board.timer.remainingMs} totalMs={board.timer.totalMs} size="desk" />
                <form action="/api/desk/auction" method="post" className="flex flex-wrap gap-2">
                  <Button type="submit" name="intent" value="timer_add" variant="outline" className="h-11 bg-card">
                    +10 seconds
                  </Button>
                  <Button type="submit" name="intent" value="timer_restart" variant="outline" className="h-11 bg-card">
                    Restart timer
                  </Button>
                  <Button type="submit" name="intent" value="timer_stop" variant="outline" className="h-11 bg-card">
                    Stop timer
                  </Button>
                </form>
              </div>
            ) : (
              <form action="/api/desk/auction" method="post">
                <Button type="submit" name="intent" value="timer_restart" variant="outline" className="h-11 bg-card">
                  Start the bid timer
                </Button>
              </form>
            )}
            <form action="/api/desk/auction" method="post" className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="intent" value="bid" />
              {[1, 2, 5].map((times) => {
                const step = bidStepFor(bid, board.bidSteps) * times;
                return (
                  <Button key={times} type="submit" name="bump" value={step} variant="outline" className="h-10 bg-card">
                    +{step}
                  </Button>
                );
              })}
              <label className="grid gap-1 text-xs">
                Set the bid (CSP)
                <input name="price" inputMode="numeric" defaultValue={bid} className={`${selectClass} w-28`} />
              </label>
              <Button type="submit" className="h-10">
                Set bid
              </Button>
            </form>
            {canUndo ? (
              <form action="/api/desk/auction" method="post">
                <input type="hidden" name="intent" value="undo_bid" />
                <Button type="submit" variant="outline" className="h-11 bg-card">
                  Undo last bid
                </Button>
              </form>
            ) : null}
            <form action="/api/desk/auction" method="post" className="flex flex-wrap gap-2">
              <input type="hidden" name="intent" value="sold" />
              {series.sides.map((side) => (
                <Button key={side.id} type="submit" name="team_id" value={side.id} className="h-11">
                  Sold to {side.name} for {csp(bid)}
                </Button>
              ))}
            </form>
            <form action="/api/desk/auction" method="post">
              <input type="hidden" name="intent" value="clear" />
              <Button type="submit" variant="outline" className="h-10 bg-card">
                Unsold, take off the block
              </Button>
            </form>
          </div>
        </section>
      ) : (
        <section className="grid gap-4 border border-foreground/15 bg-card p-4">
          <h2 className="font-serif text-2xl">Nobody is on the block</h2>
          {pool.length === 0 ? (
            <p className="text-muted-foreground">The pool is empty. Everyone registered has been placed.</p>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <form action="/api/desk/auction" method="post" className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="intent" value="draw" />
                <label className="grid gap-1 text-xs">
                  Draw from
                  <select name="group_id" className={`${selectClass} w-56`} defaultValue="">
                    <option value="">Whole pool ({pool.length})</option>
                    {groups.map((group) => (
                      <option key={group.id} value={group.id} disabled={group.waiting === 0}>
                        {group.name} ({group.waiting} left)
                      </option>
                    ))}
                    <option value="none" disabled={!pool.some((player) => player.groupId == null)}>
                      No group ({pool.filter((player) => player.groupId == null).length} left)
                    </option>
                  </select>
                </label>
                <Button type="submit" className="h-11">
                  Draw a random player
                </Button>
              </form>
              <form action="/api/desk/auction" method="post" className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="intent" value="put" />
                <label className="grid gap-1 text-xs">
                  Or choose one
                  <select name="id" className={`${selectClass} w-64`}>
                    {pool.map((player) => (
                      <option key={player.id} value={player.id}>
                        {player.fullName} · {player.role}
                        {player.groupId ? ` · ${groups.find((group) => group.id === player.groupId)?.name ?? ""}` : ""}
                        {player.unsoldCount > 0 ? " · unsold" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <Button type="submit" variant="outline" className="h-10 bg-card">
                  Put on the block
                </Button>
              </form>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            {pool.length} in the pool. Starting bid is the base price, {csp(basePrice)}.
          </p>
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-2">
        {board.sides.map((side) => (
          <div key={side.id} className="border border-foreground/15 bg-card p-4">
            <h2 className="flex flex-wrap items-center gap-2 font-serif text-xl">
              {side.name}
              {purseLow(side.spent, settings.maxPurse) ? <LowPurse left={Math.max(0, settings.maxPurse - side.spent)} /> : null}
            </h2>
            <p className="mt-1 text-sm">
              {side.players.length}
              {settings.maxSquad > 0 ? ` of ${settings.maxSquad}` : ""} {side.players.length === 1 && settings.maxSquad === 0 ? "player" : "players"} · {csp(side.spent)} spent
              {settings.maxPurse > 0 ? ` · ${csp(Math.max(0, settings.maxPurse - side.spent))} left` : ""}
            </p>
          </div>
        ))}
      </section>

      <section className="grid gap-3">
        <h2 className="font-serif text-2xl">Bid log</h2>
        {bids.length === 0 ? <p className="text-muted-foreground">No bids recorded yet. Every player put on the block, every bid, sale and unsold call shows here.</p> : null}
        {bids.length > 0 ? (
          <ul className="divide-y divide-foreground/10 border border-foreground/15 bg-card text-sm">
            {bids.map((bid) => (
              <li key={bid.id} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2">
                <span>
                  <strong>{bid.playerName}</strong>{" "}
                  <span className="text-muted-foreground">
                    {bid.kind === "open" ? "put on the block" : bid.kind === "bid" ? "bid" : bid.kind === "sold" ? `sold to ${bid.groupName}` : "unsold"}
                  </span>
                </span>
                <span className="tabular-nums">
                  {bid.kind === "open" ? "" : `${csp(bid.amount)} · `}
                  <span className="text-xs text-muted-foreground">{bid.at}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}

export function HistoryTab({ history }: { history: HistoryItem[] }) {
  return (
    <div className="grid gap-3">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Every change made at the desk is listed here. Placing, returning, withdrawing or selling a player can be undone.
      </p>
      {history.length === 0 ? <p className="font-serif text-lg">Nothing yet.</p> : null}
      {history.map((item) => (
        <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border border-foreground/15 bg-card px-4 py-3">
          <div>
            <p className="font-medium">{item.action}</p>
            {item.detail ? <p className="text-sm text-muted-foreground">{item.detail}</p> : null}
            <p className="text-xs text-muted-foreground">{item.at}</p>
          </div>
          {item.undoable ? (
            <form action="/api/desk/undo" method="post">
              <input type="hidden" name="id" value={item.id} />
              <Button type="submit" variant="outline" className="h-10 gap-2 bg-card">
                <Undo2 className="size-4" aria-hidden="true" /> Undo
              </Button>
            </form>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function SecurityTab() {
  return (
    <div className="grid gap-6">
    <section className="grid max-w-lg gap-4 border border-foreground/15 bg-card p-4">
      <h2 className="font-serif text-2xl">Change the desk password</h2>
      <p className="text-sm text-muted-foreground">
        The new password works from now on. The password stored as the site&apos;s ADMIN_PASSWORD secret keeps working as a master key, so you can always get back in.
      </p>
      <form action="/api/desk/password" method="post" className="grid gap-4">
        <label className="grid gap-1.5 text-sm">
          Current password
          <input type="password" name="current" required autoComplete="current-password" className={selectClass} />
        </label>
        <label className="grid gap-1.5 text-sm">
          New password (at least 8 characters)
          <input type="password" name="next" required minLength={8} autoComplete="new-password" className={selectClass} />
        </label>
        <label className="grid gap-1.5 text-sm">
          New password again
          <input type="password" name="again" required minLength={8} autoComplete="new-password" className={selectClass} />
        </label>
        <Button type="submit" className="h-10 w-fit">
          Change password
        </Button>
      </form>
    </section>
    <section className="grid max-w-lg gap-4 border border-foreground/15 bg-card p-4">
      <h2 className="font-serif text-2xl">Scorer password</h2>
      <p className="text-sm text-muted-foreground">
        Give a volunteer this password so they can score a match ball by ball. It opens only the Live scoring screen: no players, no auction, no settings. Sign in on the same Club desk page.
      </p>
      <form action="/api/desk/scorer" method="post" className="grid gap-4">
        <input type="hidden" name="intent" value="set" />
        <label className="grid gap-1.5 text-sm">
          Your desk password (to confirm it is you)
          <input type="password" name="current" required autoComplete="current-password" className={selectClass} />
        </label>
        <label className="grid gap-1.5 text-sm">
          Scorer password (at least 6 characters)
          <input type="password" name="next" required minLength={6} autoComplete="new-password" className={selectClass} />
        </label>
        <Button type="submit" className="h-10 w-fit">
          Save scorer password
        </Button>
      </form>
      <form action="/api/desk/scorer" method="post">
        <input type="hidden" name="intent" value="remove" />
        <Button type="submit" variant="outline" className="h-10 bg-card">
          Turn scorer login off
        </Button>
      </form>
    </section>
    <section className="grid max-w-lg gap-3 border border-foreground/15 bg-card p-4">
      <h2 className="font-serif text-2xl">Backup</h2>
      <p className="text-sm text-muted-foreground">
        Download everything the desk holds as one file: players (with phones and emails), matches, scorecards, bids, news, pages and settings. Photos and passwords are not included. Keep the file private and download one before the auction. The site also saves a copy by itself once a day into the backups folder next to the site (the last 14 are kept), as long as it is running on a computer with a disk.
      </p>
      <a href="/api/desk/backup" download className="inline-flex h-10 w-fit items-center gap-2 bg-primary px-4 text-sm font-semibold text-primary-foreground">
        <DatabaseBackup className="size-4" aria-hidden="true" /> Download a full backup
      </a>
    </section>
    </div>
  );
}

export function MediaTab({ gallery, sponsors }: { gallery: MediaItem[]; sponsors: MediaItem[] }) {
  return (
    <div className="grid gap-6">
      <form action="/api/desk/media" method="post" encType="multipart/form-data" className="grid gap-3 border border-foreground/15 bg-card p-4">
        <h2 className="font-serif text-2xl">Add a photo or a sponsor logo</h2>
        <input type="hidden" name="intent" value="add" />
        <label className="grid gap-1.5 text-sm">
          Where does it go?
          <select name="kind" className={selectClass} defaultValue="gallery">
            <option value="gallery">Gallery (match and club photos)</option>
            <option value="sponsor">Sponsor logo (shown in the footer)</option>
          </select>
        </label>
        <TextField id="media-title" label="Caption or sponsor name" name="title" maxLength={80} />
        <TextField id="media-link" label="Sponsor website (optional, sponsors only)" name="link" type="url" placeholder="https://" maxLength={200} />
        <TextField id="media-sort" label="Order (lower shows first)" name="sort" inputMode="numeric" defaultValue="100" maxLength={3} />
        <label className="grid gap-1.5 text-sm">
          Image file
          <ImagePick required className="text-sm" />
        </label>
        <Button type="submit" className="h-10 w-fit">
          Upload
        </Button>
      </form>
      <MediaList title="Sponsors" items={sponsors} />
      <MediaList title="Gallery" items={gallery} />
    </div>
  );
}

function MediaList({ title, items }: { title: string; items: MediaItem[] }) {
  return (
    <section className="grid gap-3">
      <h2 className="font-serif text-2xl">{title}</h2>
      {items.length === 0 ? <p className="text-muted-foreground">Nothing uploaded yet.</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.id} className="grid gap-2 border border-foreground/15 bg-card p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/media/${item.id}`} alt={item.title || title} className="h-32 w-full bg-muted object-contain" />
            <p className="text-sm">
              {item.title || "Untitled"} {item.published ? "" : "(hidden)"}
            </p>
            <div className="flex gap-2">
              <MediaButton intent="toggle" id={item.id} label={item.published ? "Hide" : "Show"} />
              <MediaButton intent="remove" id={item.id} label="Delete" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function MediaButton({ intent, id, label }: { intent: string; id: string; label: string }) {
  return (
    <form action="/api/desk/media" method="post">
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="outline" className="h-9 bg-card">
        {label}
      </Button>
    </form>
  );
}

export function MatchStatsPanel({ matchId, players, rows }: { matchId: string; players: AdminPlayer[]; rows: StatRow[] }) {
  const mine = rows.filter((row) => row.matchId === matchId);
  const small = `${selectClass} w-20`;
  return (
    <details className="mt-3 border border-foreground/10 bg-background px-3 py-2">
      <summary className="cursor-pointer text-sm">Player stats for this match ({mine.length})</summary>
      <div className="mt-3 grid gap-3">
        {mine.map((row) => (
          <div key={row.playerId} className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/10 pb-2 text-sm">
            <span>
              <strong>{row.playerName}</strong> · {row.runs} ({row.balls}) · {row.wickets}/{row.runsConceded} in {oversText(row.ballsBowled)} ov
            </span>
            <form action="/api/desk/stats" method="post">
              <input type="hidden" name="intent" value="remove" />
              <input type="hidden" name="match_id" value={matchId} />
              <input type="hidden" name="registration_id" value={row.playerId} />
              <Button type="submit" variant="outline" className="h-8 bg-card">
                Remove
              </Button>
            </form>
          </div>
        ))}
        <form action="/api/desk/stats" method="post" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="intent" value="save" />
          <input type="hidden" name="match_id" value={matchId} />
          <label className="grid gap-1 text-xs">
            Player
            <select name="registration_id" className={`${selectClass} w-52`} required>
              {players
                .filter((player) => player.status !== "withdrawn")
                .map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.fullName}
                  </option>
                ))}
            </select>
          </label>
          {[
            ["runs", "Runs"],
            ["balls", "Balls"],
            ["overs", "Overs bowled"],
            ["wickets", "Wkts"],
            ["runs_conceded", "Runs given"],
          ].map(([name, label]) => (
            <label key={name} className="grid gap-1 text-xs">
              {label}
              <input name={name} inputMode="decimal" className={small} placeholder="0" />
            </label>
          ))}
          <Button type="submit" className="h-10">
            Save stats
          </Button>
        </form>
        <p className="text-xs text-muted-foreground">Saving again for the same player in this match replaces the row. Overs like 3.2 mean 3 overs and 2 balls.</p>
      </div>
    </details>
  );
}


export function TournamentsTab({ tournaments, managedId }: { tournaments: TournamentSummary[]; managedId: string }) {
  return (
    <div className="grid gap-6">
      <section className="grid gap-1">
        <h2 className="font-serif text-3xl">Tournaments and leagues</h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Each tournament keeps its own players, groups, auctions, matches, news, gallery, rules text and limits. Registration and the website follow the live tournament. You can prepare another tournament here without changing what the public sees.
        </p>
      </section>
      <ul className="grid gap-3">
        {tournaments.map((item) => (
          <li key={item.id} className={`grid gap-3 border-2 p-4 lg:grid-cols-[1fr_auto] lg:items-center ${item.live ? "border-[#c0392b] bg-[#c0392b]/5" : "border-foreground/15 bg-card"}`}>
            <div className="grid gap-2">
              <form action="/api/desk/tournament" method="post" className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="intent" value="rename" />
                <input type="hidden" name="tournament_id" value={item.id} />
                <label className="grid gap-1 text-xs">
                  Name
                  <input name="name" defaultValue={item.name} maxLength={60} className={`${selectClass} w-64`} />
                </label>
                <Button type="submit" variant="outline" className="h-10 bg-card">
                  Rename
                </Button>
                {item.live ? <span className="inline-flex h-10 items-center bg-[#c0392b] px-3 font-display text-sm tracking-[0.16em] text-white uppercase">Live on the website</span> : null}
                {item.id === managedId ? <span className="inline-flex h-10 items-center border-2 border-foreground px-3 text-xs tracking-[0.14em] uppercase">Managing</span> : null}
              </form>
              <p className="text-sm text-muted-foreground tabular-nums">
                {item.players} players · {item.matches} matches · created {item.createdOn}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {item.id !== managedId ? (
                <form action="/api/desk/tournament" method="post">
                  <input type="hidden" name="intent" value="manage" />
                  <input type="hidden" name="tournament_id" value={item.id} />
                  <input type="hidden" name="tab" value="season" />
                  <Button type="submit" variant="outline" className="h-11 bg-card">
                    Manage this
                  </Button>
                </form>
              ) : null}
              {!item.live ? (
                <form action="/api/desk/tournament" method="post">
                  <input type="hidden" name="intent" value="live" />
                  <input type="hidden" name="tournament_id" value={item.id} />
                  <Button type="submit" className="h-11">
                    Make live
                  </Button>
                </form>
              ) : null}
              {!item.live && item.players === 0 && item.matches === 0 ? (
                <form action="/api/desk/tournament" method="post">
                  <input type="hidden" name="intent" value="remove" />
                  <input type="hidden" name="tournament_id" value={item.id} />
                  <Button type="submit" variant="outline" className="h-11 bg-card">
                    Remove
                  </Button>
                </form>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <form action="/api/desk/tournament" method="post" className="grid gap-3 border border-foreground/15 bg-card p-4">
        <input type="hidden" name="intent" value="create" />
        <h3 className="font-serif text-2xl">Start a new tournament</h3>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">
            Name
            <input name="name" required minLength={2} maxLength={60} placeholder="Summer League 2027" className={`${selectClass} w-64`} />
          </label>
          <label className="grid gap-1 text-sm">
            Copy the groups, texts and limits from
            <select name="copy_from" defaultValue={managedId} className={`${selectClass} w-64`}>
              <option value="">Start empty with the standard texts</option>
              {tournaments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" name="go_live" className="size-5" /> Make it live now
          </label>
          <Button type="submit" className="h-11">
            Create tournament
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Players, matches, news, gallery and auction results are never copied. Dates are left blank for you to set. After creating, you switch to managing the new tournament.
        </p>
      </form>
    </div>
  );
}

export function SocialTab({ posts, handle }: { posts: SocialPost[]; handle: string }) {
  return (
    <div className="grid gap-6">
      <p className="border-l-4 border-primary bg-card px-4 py-3 text-sm">
        Reels and posts show as a sliding row on the home page (latest twelve) and in full on the Reels and updates page, which also has a tap-to-load live feed of your whole Instagram account when a username is saved. Nothing here uses the Instagram API, so it is free and the website never waits on Instagram: visitors only connect to Instagram when they tap play.
      </p>
      <form action="/api/desk/social" method="post" className="flex flex-wrap items-end gap-3 border border-foreground/15 bg-card p-4">
        <input type="hidden" name="intent" value="handle" />
        <TextField id="ig-handle" label="Instagram username (for the Follow button)" name="handle" defaultValue={handle} placeholder="classic_strikers" maxLength={60} />
        <Button type="submit" variant="outline" className="h-10 bg-card">
          Save username
        </Button>
      </form>
      <form action="/api/desk/social" method="post" encType="multipart/form-data" className="grid gap-3 border border-foreground/15 bg-card p-4">
        <h2 className="font-serif text-2xl">Add a reel or post</h2>
        <input type="hidden" name="intent" value="add" />
        <TextField id="ig-url" label="Link (open the reel on Instagram, tap Share, Copy link)" name="url" type="url" placeholder="https://www.instagram.com/reel/…" required maxLength={300} />
        <TextField id="ig-caption" label="Caption (optional)" name="caption" maxLength={200} />
        <label className="grid gap-1.5 text-sm">
          Cover picture (required, a screenshot of the reel works well)
          <ImagePick required className="text-sm" />
        </label>
        <label className="grid gap-1.5 text-sm">
          Video file (optional, MP4 or WebM up to 50 MB). With a video, visitors watch only the video on your site. Without one, Instagram&apos;s own player opens, and for some reels it only says &quot;Watch on Instagram&quot;. Adding the file always plays it here.
          <input type="file" name="video" accept="video/mp4,video/webm" className="text-sm" />
        </label>
        <Button type="submit" className="h-10 w-fit">
          Add to the website
        </Button>
      </form>
      <section className="grid gap-3">
        <h2 className="font-serif text-2xl">
          On the website ({posts.filter((post) => post.published).length} showing{posts.some((post) => !post.published) ? `, ${posts.filter((post) => !post.published).length} hidden` : ""})
        </h2>
        {posts.length === 0 ? <p className="text-muted-foreground">Nothing added yet.</p> : null}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {posts.map((post) => (
            <div key={post.id} className="grid gap-2 border border-foreground/15 bg-card p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/social/${post.id}`} alt="" className="h-40 w-full bg-muted object-cover" />
              <p className="text-sm">
                {post.kind === "reel" ? "Reel" : "Post"}: {post.caption || "No caption"} {post.published ? "" : "(hidden)"}
              </p>
              <p className="text-xs text-muted-foreground">{post.hasVideo ? "Plays the video on the website" : post.kind === "reel" ? "No video file: visitors who tap this reel are sent to Instagram. Add the video file so it plays on the website." : "Shows Instagram's embed when tapped."}</p>
              <form action="/api/desk/social" method="post" encType="multipart/form-data" className="grid gap-1.5">
                <input type="hidden" name="intent" value="video" />
                <input type="hidden" name="id" value={post.id} />
                <input type="file" name="video" accept="video/mp4,video/webm" required className="w-full text-xs" aria-label="Video file" />
                <Button type="submit" variant="outline" className="h-9 bg-card">
                  {post.hasVideo ? "Replace video" : "Add video"}
                </Button>
              </form>
              {post.hasVideo ? <SocialButton intent="remove_video" id={post.id} label="Remove video" /> : null}
              <form action="/api/desk/social" method="post" className="grid gap-1.5">
                <input type="hidden" name="intent" value="caption" />
                <input type="hidden" name="id" value={post.id} />
                <input name="caption" defaultValue={post.caption} maxLength={200} aria-label="Caption" placeholder="Caption" className="h-9 w-full border border-input bg-card px-2 text-sm" />
                <Button type="submit" variant="outline" className="h-9 bg-card">
                  Save caption
                </Button>
              </form>
              <a href={`https://www.instagram.com/${post.kind === "reel" ? "reel" : "p"}/${post.code}/`} target="_blank" rel="noopener noreferrer" className="text-xs underline underline-offset-4">
                Open the Instagram link
              </a>
              <div className="flex gap-2">
                <SocialButton intent="toggle" id={post.id} label={post.published ? "Hide" : "Show"} />
              </div>
              <details className="border border-destructive/30 px-2 py-1">
                <summary className="cursor-pointer text-sm text-destructive">Delete this item…</summary>
                <div className="mt-2 grid gap-2">
                  <p className="text-xs text-muted-foreground">This removes it and its picture and video for good. Use Hide to keep it.</p>
                  <SocialButton intent="remove" id={post.id} label="Yes, delete it" />
                </div>
              </details>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function SocialButton({ intent, id, label }: { intent: string; id: string; label: string }) {
  return (
    <form action="/api/desk/social" method="post">
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="outline" className="h-9 bg-card">
        {label}
      </Button>
    </form>
  );
}
