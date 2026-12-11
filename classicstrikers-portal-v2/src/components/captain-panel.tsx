import { TeamLogo } from "@/components/team-logo";
import { AutoRefresh } from "@/components/auto-refresh";
import { LotTimer } from "@/components/lot-timer";
import { groupColor } from "@/components/player-card";
import { PlayerPhoto } from "@/components/player-photo";
import { LowPurse } from "@/components/low-purse";
import { purseLow, csp } from "@/lib/content";
import type { Board, Settings } from "@/lib/data";

export function CaptainPanel({ board, settings, teamId }: { board: Board; settings: Settings; teamId: number | null }) {
  const side = board.sides.find((item) => item.id === teamId);
  const left = settings.maxPurse > 0 && side ? Math.max(0, settings.maxPurse - side.spent) : null;
  const places = settings.maxSquad > 0 && side ? Math.max(0, settings.maxSquad - side.players.length) : null;
  const lot = board.player;
  const bid = Math.max(board.bid, settings.basePrice);

  return (
    <section className="grid gap-4 border-2 border-[#d4a72c] bg-card p-4 sm:p-6" aria-label="Captain's view">
      <AutoRefresh seconds={2} idleSeconds={20} watchAuction />
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-8 place-items-center bg-[#d4a72c] font-display text-[#1c1412]">C</span>
        <h2 className="font-serif text-2xl">Captain&apos;s view{side ? `: ${side.name}` : ""}</h2>
        {side ? <TeamLogo id={side.logoId} name={side.name} className="size-10 border border-foreground/15 bg-muted" /> : null}
      </div>
      {side && left != null && purseLow(side.spent, settings.maxPurse) ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 border-2 border-[#c0392b] bg-[#c0392b]/10 p-3">
          <LowPurse left={left} />
          <p className="text-sm font-semibold">Less than 10% of your money is left. Bid carefully.</p>
        </div>
      ) : null}
      {side ? (
        <>
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="border border-foreground/15 p-3">
              <dt className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Spent</dt>
              <dd className="font-display text-xl tabular-nums sm:text-2xl">{csp(side.spent)}</dd>
            </div>
            <div className={`border p-3 ${left != null && side && purseLow(side.spent, settings.maxPurse) ? "border-2 border-[#c0392b] bg-[#c0392b]/10" : "border-foreground/15"}`}>
              <dt className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Money left</dt>
              <dd className="font-display text-xl tabular-nums sm:text-2xl">{left == null ? "No limit" : csp(left)}</dd>
            </div>
            <div className="border border-foreground/15 p-3">
              <dt className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Places left</dt>
              <dd className="font-display text-xl tabular-nums sm:text-2xl">{places == null ? "Open" : places}</dd>
            </div>
          </dl>
          <ul className="grid gap-2">
            {side.players.map((item) => (
              <li key={item.id} className="flex items-center gap-3 border-t border-foreground/10 pt-2 first:border-t-0 first:pt-0">
                <PlayerPhoto id={item.id} name={item.fullName} version={item.photoV} className="aspect-[4/5] w-10 shrink-0 text-sm" />
                <span className="min-w-0 flex-1 truncate font-serif text-lg">{item.fullName}</span>
                <span className="font-display text-lg tabular-nums">{csp(item.auctionPrice ?? 0)}</span>
              </li>
            ))}
            {side.players.length === 0 ? <li className="text-muted-foreground">Nobody in your squad yet.</li> : null}
          </ul>
        </>
      ) : (
        <p className="text-muted-foreground">The organisers have not placed you in a group yet. Your squad shows here once it has.</p>
      )}
      <div className="border-t border-foreground/15 pt-4" style={side ? { borderTopColor: groupColor(side.id) } : undefined}>
        <p className="text-xs tracking-[0.2em] text-muted-foreground uppercase">On the block now</p>
        {lot ? (
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <PlayerPhoto id={lot.id} name={lot.fullName} version={lot.photoV} className="aspect-[4/5] w-16 shrink-0 text-xl" />
            <div className="min-w-0 flex-1">
              {board.group ? <p className="mb-1 w-fit bg-[#d4a72c] px-2 py-0.5 text-xs font-semibold tracking-[0.14em] text-[#1c1412] uppercase">{board.group.name}</p> : null}
              <p className="font-serif text-2xl">{lot.fullName}</p>
              <p className="text-sm text-muted-foreground">
                {lot.role} · {lot.batting} bat
              </p>
              <p className="font-display text-3xl text-primary">{csp(bid)}</p>
            </div>
            {board.timer ? <LotTimer remainingMs={board.timer.remainingMs} totalMs={board.timer.totalMs} size="desk" /> : null}
          </div>
        ) : (
          <p className="mt-1 font-serif text-lg">Nobody yet. This updates by itself.</p>
        )}
      </div>
    </section>
  );
}
