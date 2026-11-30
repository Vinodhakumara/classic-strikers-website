import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { KeepAwake } from "@/components/keep-awake";
import { Frame, Opening } from "@/components/frame";
import { LotTimer } from "@/components/lot-timer";
import { QrCode } from "@/components/qr-code";
import { SoldChime, SoundToggle } from "@/components/sound";
import { PlayerPhoto } from "@/components/player-photo";
import { groupColor, Stats } from "@/components/player-card";
import { rs } from "@/lib/content";
import { getBoard, getSettings, type Board } from "@/lib/data";
import { siteOrigin } from "@/lib/site";

export const metadata = { title: "Auction board", robots: { index: false } };

export default function BoardPage() {
  return (
    <Suspense fallback={<Opening label="Auction board" />}>
      <BoardBody />
    </Suspense>
  );
}

async function BoardBody() {
  const [board, settings, origin] = await Promise.all([getBoard(), getSettings(), siteOrigin()]);
  const player = board.player;
  const bid = Math.max(board.bid, settings.basePrice);
  return (
    <div className="hero-surface min-h-[80vh]">
      <AutoRefresh seconds={3} />
      <KeepAwake />
      {board.lastSold ? <SoldOverlay sold={board.lastSold} /> : null}
      <Frame className="grid gap-10 py-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <p className="text-xs tracking-[0.3em] text-[#e9b8c1] uppercase">
            {settings.clubName} · Live auction · Base price {rs(settings.basePrice)}
          </p>
          <div className="flex items-start gap-5">
            <SoundToggle />
            <div className="hidden sm:block">
              <QrCode url={`${origin}/auction`} label="Follow live on your phone" />
            </div>
          </div>
        </div>
        {player ? (
          <section className="grid items-center gap-8 md:grid-cols-[20rem_1fr]">
            <PlayerPhoto id={player.id} name={player.fullName} version={player.photoV} className="aspect-[4/5] w-24 border-4 border-[#f7f1e6]/80 text-6xl sm:w-full sm:max-w-80 sm:text-8xl" />
            <div className="grid gap-3 sm:gap-5">
              <h1 className="font-serif text-4xl leading-tight sm:text-7xl xl:text-8xl">{player.fullName}</h1>
              <p className="text-base tracking-[0.12em] text-[#e9b8c1] uppercase sm:text-xl xl:text-3xl">
                {player.role} · {player.batting} bat · {player.battingOrder}
              </p>
              {player.bowling ? <p className="hidden text-lg text-[#f7f1e6]/80 sm:block">{player.bowling}</p> : null}
              <div className="grid grid-cols-2 items-end gap-4 sm:gap-6">
                <div>
                  <p className="text-xs tracking-[0.3em] text-[#e9b8c1] uppercase sm:text-sm">Current bid</p>
                  <p className="font-display text-[clamp(1.75rem,9vw,3rem)] whitespace-nowrap sm:text-6xl xl:text-7xl">{rs(bid)}</p>
                </div>
                {board.timer ? <LotTimer remainingMs={board.timer.remainingMs} totalMs={board.timer.totalMs} /> : null}
              </div>
              <div className="bg-[#f7f1e6]/10 p-4 text-[#f7f1e6] xl:scale-110 xl:origin-left [&_dt]:text-[#e9b8c1]">
                <Stats stats={player.stats} />
              </div>
            </div>
          </section>
        ) : (
          <section className="py-16">
            <h1 className="font-serif text-5xl sm:text-6xl">Waiting for the next player</h1>
            <p className="mt-4 font-serif text-2xl text-[#f7f1e6]/80">This screen updates by itself.</p>
          </section>
        )}
        <section className="grid gap-6 md:grid-cols-2">
          {board.sides.map((side) => (
            <div key={side.id} className="border border-[#f7f1e6]/30 bg-black/20 p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-2xl tracking-[0.14em] uppercase xl:text-4xl" style={{ borderLeft: `8px solid ${groupColor(side.id)}`, paddingLeft: "0.75rem" }}>
                  {side.name}
                </h2>
                <p className="text-sm text-[#e9b8c1]">
                  {side.players.length}
                  {settings.maxSquad > 0 ? `/${settings.maxSquad}` : ""} {side.players.length === 1 ? "player" : "players"} · {rs(side.spent)}
                  {settings.maxPurse > 0 ? ` · ${rs(Math.max(0, settings.maxPurse - side.spent))} left` : ""}
                </p>
              </div>
              <ul className="mt-3 grid gap-2">
                {side.players.length === 0 ? <li className="text-[#f7f1e6]/70">No players yet.</li> : null}
                {side.players.map((item) => (
                  <li key={item.id} className="flex items-center gap-3">
                    <PlayerPhoto id={item.id} name={item.fullName} version={item.photoV} className="aspect-[4/5] w-9 shrink-0 text-xs" />
                    <span className="flex-1 xl:text-xl">{item.fullName}</span>
                    <span className="font-display">{rs(item.auctionPrice ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </Frame>
    </div>
  );
}

function SoldOverlay({ sold }: { sold: NonNullable<Board["lastSold"]> }) {
  const color = groupColor(sold.groupId);
  return (
    <div className="sold-overlay fixed inset-0 z-50 grid place-items-center bg-black/80 p-6" role="alert">
      <SoldChime />
      <div className="sold-stamp grid max-w-3xl justify-items-center gap-5 text-center">
        <p className="font-display text-7xl tracking-[0.2em] sm:text-9xl" style={{ color }}>
          SOLD!
        </p>
        <PlayerPhoto id={sold.player.id} name={sold.player.fullName} version={sold.player.photoV} className="aspect-[4/5] w-48 border-4 text-6xl sm:w-64" />
        <h2 className="font-serif text-4xl text-[#f7f1e6] sm:text-6xl">{sold.player.fullName}</h2>
        <p className="font-display text-5xl text-[#f7f1e6] sm:text-7xl">{rs(sold.price)}</p>
        {sold.groupName ? (
          <p className="px-5 py-2 font-display text-2xl tracking-[0.16em] text-[#1c1412] uppercase sm:text-4xl" style={{ backgroundColor: color }}>
            {sold.groupName}
          </p>
        ) : null}
      </div>
    </div>
  );
}
