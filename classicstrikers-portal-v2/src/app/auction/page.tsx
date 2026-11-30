import { Suspense } from "react";
import { Frame, Opening, PageHero } from "@/components/frame";
import { PlayerTile, tileGrid } from "@/components/player-card";
import { Prose } from "@/components/prose";
import { rs } from "@/lib/content";
import { block, getBlocks, getRegistrationCount, getRoster, getSeries, getSettings } from "@/lib/data";

export const metadata = { title: "Auction" };

export default function AuctionPage() {
  return (
    <Suspense fallback={<Opening label="Auction" />}>
      <AuctionBody />
    </Suspense>
  );
}

async function AuctionBody() {
  const [settings, blocks, series, roster, registered] = await Promise.all([
    getSettings(),
    getBlocks(),
    getSeries(),
    getRoster(),
    getRegistrationCount(),
  ]);
  const note = block(blocks, "auction_note", "The auction", "");
  const showNames = settings.rosterPublic;
  const placed = roster.filter((player) => player.status === "sold");
  const pool = roster.filter((player) => player.status === "registered");
  const topPrice = placed.reduce((best, player) => Math.max(best, player.auctionPrice ?? 0), 0);

  return (
    <>
      <PageHero
        eyebrow={settings.seasonName}
        title="Auction"
        lede={`Every player's base price is ${rs(settings.basePrice)}. ${settings.auctionOpen ? "The auction is open." : "The auction opens after registration."}`}
      />
      <Frame className="grid gap-10 py-10">
        <div className="grid items-start gap-6 md:grid-cols-[2fr_1fr]">
          <Prose text={note.body} className="space-y-4 font-serif text-xl leading-relaxed" />
          <dl className="grid grid-cols-3 border border-foreground/15 bg-card text-center md:grid-cols-1">
            {[
              ["Registered", registered],
              ["Placed", placed.length],
              ["In the pool", pool.length],
            ].map(([label, value]) => (
              <div key={label} className="border-r border-foreground/10 p-4 last:border-r-0 md:border-r-0 md:border-b md:last:border-b-0">
                <dt className="text-[0.65rem] tracking-[0.18em] text-muted-foreground uppercase">{label}</dt>
                <dd className="font-display text-3xl tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid gap-6">
          {series.sides.map((side) => {
            const squad = placed.filter((player) => player.teamId === side.id);
            return (
              <section key={side.id} className="border border-foreground bg-card">
                <header className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
                  <h2 className="font-display text-xl tracking-[0.14em] uppercase">{side.name}</h2>
                  <span className="text-sm tabular-nums">
                    {squad.length}
                    {settings.maxSquad > 0 ? ` of ${settings.maxSquad}` : ""} placed · {rs(squad.reduce((sum, player) => sum + (player.auctionPrice ?? 0), 0))}
                    {settings.maxPurse > 0 ? ` of ${rs(settings.maxPurse)}` : ""}
                  </span>
                </header>
                <div className="p-3">
                  {showNames && squad.length > 0 ? (
                    <div className={tileGrid}>
                      {squad.map((player) => (
                        <PlayerTile key={player.id} player={player} top={topPrice > 0 && player.auctionPrice === topPrice} />
                      ))}
                    </div>
                  ) : (
                    <p className="px-1 py-4 font-serif text-lg">
                      {squad.length === 0
                        ? "No player placed yet."
                        : `${squad.length} placed. Names stay with the desk until the list is published.`}
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <section className="border border-foreground bg-card">
          <header className="flex items-center justify-between bg-[#1c1412] px-4 py-3 text-[#f7f1e6]">
            <h2 className="font-display text-xl tracking-[0.14em] uppercase">Still in the pool</h2>
            <span className="text-sm tabular-nums">{pool.length} waiting</span>
          </header>
          <div className="p-3">
            {!showNames ? (
              <p className="px-1 py-4 font-serif text-lg">{pool.length === 0 ? "The pool is empty." : `${pool.length} names are with the desk.`}</p>
            ) : pool.length === 0 ? (
              <p className="px-1 py-4 font-serif text-lg">The pool is empty.</p>
            ) : (
              <div className={tileGrid}>
                {pool.map((player) => (
                  <PlayerTile key={player.id} player={player} />
                ))}
              </div>
            )}
          </div>
        </section>
      </Frame>
    </>
  );
}
