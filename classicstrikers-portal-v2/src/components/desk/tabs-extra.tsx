import { DatabaseBackup, Monitor, Undo2 } from "lucide-react";
import { selectClass, TextField } from "@/components/field";
import { PlayerPhoto } from "@/components/player-photo";
import { Stats } from "@/components/player-card";
import { LotTimer } from "@/components/lot-timer";
import { Button } from "@/components/ui/button";
import { rs } from "@/lib/content";
import { oversText, type AdminPlayer, type Board, type BidItem, type HistoryItem, type MediaItem, type Series, type Settings, type StatRow } from "@/lib/data";

export function AuctionTab({ board, pool, series, basePrice, bids, settings }: { board: Board; pool: AdminPlayer[]; series: Series; basePrice: number; bids: BidItem[]; settings: Settings }) {
  const current = board.player;
  const bid = Math.max(board.bid, basePrice);
  const canUndo = current != null && bids.find((item) => item.playerName === current.fullName)?.kind === "bid";
  return (
    <div className="grid gap-6">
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

      {current ? (
        <section className="grid gap-5 border border-foreground bg-card p-4 md:grid-cols-[10rem_1fr]">
          <PlayerPhoto id={current.id} name={current.fullName} version={current.photoV} className="aspect-[4/5] w-40" />
          <div className="grid content-start gap-4">
            <div>
              <h2 className="font-serif text-3xl">{current.fullName}</h2>
              <p className="text-sm text-muted-foreground">
                {current.role} · {current.batting} bat · {current.battingOrder}
              </p>
              <div className="mt-2">
                <Stats stats={current.stats} />
              </div>
            </div>
            <p className="font-display text-5xl text-primary">{rs(bid)}</p>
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
              {[10, 20, 50].map((step) => (
                <Button key={step} type="submit" name="bump" value={step} variant="outline" className="h-10 bg-card">
                  +{step}
                </Button>
              ))}
              <label className="grid gap-1 text-xs">
                Set the bid (Rs.)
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
                  Sold to {side.name} for {rs(bid)}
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
              <form action="/api/desk/auction" method="post">
                <input type="hidden" name="intent" value="draw" />
                <Button type="submit" className="h-11">
                  Draw a random player from the pool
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
            {pool.length} in the pool. Starting bid is the base price, {rs(basePrice)}.
          </p>
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-2">
        {board.sides.map((side) => (
          <div key={side.id} className="border border-foreground/15 bg-card p-4">
            <h2 className="font-serif text-xl">{side.name}</h2>
            <p className="mt-1 text-sm">
              {side.players.length}
              {settings.maxSquad > 0 ? ` of ${settings.maxSquad}` : ""} {side.players.length === 1 && settings.maxSquad === 0 ? "player" : "players"} · {rs(side.spent)} spent
              {settings.maxPurse > 0 ? ` · ${rs(Math.max(0, settings.maxPurse - side.spent))} left` : ""}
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
                  {bid.kind === "open" ? "" : `${rs(bid.amount)} · `}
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
    <section className="grid max-w-lg gap-3 border border-foreground/15 bg-card p-4">
      <h2 className="font-serif text-2xl">Backup</h2>
      <p className="text-sm text-muted-foreground">
        Download everything the desk holds as one file: players (with phones and emails), matches, scorecards, bids, news, pages and settings. Photos and passwords are not included. Keep the file private and download one before the auction.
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
          <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="text-sm" />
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

