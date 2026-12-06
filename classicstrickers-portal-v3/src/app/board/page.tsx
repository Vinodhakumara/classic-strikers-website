import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { Frame, Opening } from "@/components/frame";
import { PlayerPhoto } from "@/components/player-photo";
import { groupColor, Stats } from "@/components/player-card";
import { rs } from "@/lib/content";
import { getBoard, getSettings, type Board } from "@/lib/data";

export const metadata = { title: "Auction board", robots: { index: false } };

export default function BoardPage() {
  return (
    <Suspense fallback={<Opening label="Auction board" />}>
      <BoardBody />
    </Suspense>
  );
}

async function BoardBody() {
  const [board, settings] = await Promise.all([getBoard(), getSettings()]);
  const player = board.player;
  const bid = Math.max(board.bid, settings.basePrice);
  return (
    <div className="hero-surface min-h-[80vh]">
      <AutoRefresh seconds={3} />
      {board.lastSold ? <SoldOverlay sold={board.lastSold} /> : null}
      <Frame className="grid gap-10 py-10">
        <p className="text-xs tracking-[0.3em] text-[#e9b8c1] uppercase">
          {settings.clubName} · Live auction · Base price {rs(settings.basePrice)}
        </p>
        {player ? (
          <section className="grid items-center gap-8 md:grid-cols-[20rem_1fr]">
            <PlayerPhoto id={player.id} name={player.fullName} version={player.photoV} className="aspect-[4/5] w-full max-w-80 border-4 border-[#f7f1e6]/80 text-8xl" />
            <div className="grid gap-5">
              <h1 className="font-serif text-5xl leading-tight sm:text-7xl xl:text-8xl">{player.fullName}</h1>
              <p className="text-xl tracking-[0.12em] text-[#e9b8c1] uppercase xl:text-3xl">
                {player.role} · {player.batting} bat · {player.battingOrder}
              </p>
              {player.bowling ? <p className="text-lg text-[#f7f1e6]/80">{player.bowling}</p> : null}
              <div className="bg-[#f7f1e6]/10 p-4 text-[#f7f1e6] xl:scale-110 xl:origin-left [&_dt]:text-[#e9b8c1]">
                <Stats stats={player.stats} />
              </div>
              <div>
                <p className="text-sm tracking-[0.3em] text-[#e9b8c1] uppercase">Current bid</p>
                <p className="font-display text-8xl sm:text-9xl">{rs(bid)}</p>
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
