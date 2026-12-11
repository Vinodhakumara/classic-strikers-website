import { TeamLogo } from "@/components/team-logo";
import { Suspense } from "react";
import { Frame, Opening, PageHero } from "@/components/frame";
import { PlayerTile, tileGrid } from "@/components/player-card";
import { Prose } from "@/components/prose";
import { csp } from "@/lib/content";
import { LowPurse } from "@/components/low-purse";
import { purseLow } from "@/lib/content";
import { block, getAuctionMarks, getAuctions, getBlocks, getRegistrationCount, getRoster, getSeries, getSettings } from "@/lib/data";

export const metadata = { title: "Auction" };

export default function AuctionPage() {
  return (
    <Suspense fallback={<Opening label="Auction" />}>
      <AuctionBody />
    </Suspense>
  );
}

async function AuctionBody() {
  const [settings, blocks, series, roster, registered, marks, auctions] = await Promise.all([
    getSettings(),
    getBlocks(),
    getSeries(),
    getRoster(),
    getRegistrationCount(),
    getAuctionMarks(),
    getAuctions(),
  ]);
  const liveAuction = auctions.find((item) => item.live);
  const note = block(blocks, "auction_note", "The auction", "");
  const showNames = settings.rosterPublic;
  const placed = roster.filter((player) => player.status === "sold");
  const pool = roster.filter((player) => player.status === "registered");

  return (
    <>
      <PageHero
        eyebrow={settings.seasonName}
        title="Auction"
        lede={`Every player's base price is ${csp(settings.basePrice)}. ${liveAuction ? `Live now: ${liveAuction.name}. ` : ""}${settings.auctionOpen ? "The auction is open." : "The auction opens after registration."}`}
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
                <dt className="text-xs tracking-[0.18em] text-muted-foreground uppercase">{label}</dt>
                <dd className="font-display text-3xl tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {auctions.length > 1 ? (
          <section className="grid gap-3" aria-label="All auctions">
            <h2 className="font-display text-xl tracking-[0.14em] uppercase">Auctions</h2>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {auctions.map((item) => (
                <li key={item.id} className={`border-2 bg-card p-3 ${item.live ? "border-[#c0392b]" : "border-foreground/20"}`}>
                  <p className="flex items-center justify-between gap-2 font-serif text-lg">
                    {item.name}
                    {item.live ? <span className="bg-[#c0392b] px-2 py-0.5 font-display text-xs tracking-[0.16em] text-white uppercase">Live</span> : null}
                  </p>
                  <p className="text-sm text-muted-foreground tabular-nums">
                    {item.sold} sold · {csp(item.spent)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="grid gap-6">
          {series.sides.map((side) => {
            const squad = placed.filter((player) => player.teamId === side.id);
            const spent = squad.reduce((sum, player) => sum + (player.auctionPrice ?? 0), 0);
            return (
              <section key={side.id} className="border border-foreground bg-card">
                <header className="flex flex-wrap items-center justify-between gap-2 bg-primary px-4 py-3 text-primary-foreground">
                  <h2 className="flex items-center gap-2 font-display text-xl tracking-[0.14em] uppercase">
                    <TeamLogo id={side.logoId} name={side.name} className="size-8" />
                    {side.name}
                  </h2>
                  {purseLow(spent, settings.maxPurse) ? <LowPurse left={Math.max(0, settings.maxPurse - spent)} /> : null}
                  <span className="text-sm tabular-nums">
                    {squad.length}
                    {settings.maxSquad > 0 ? ` of ${settings.maxSquad}` : ""} placed · {csp(squad.reduce((sum, player) => sum + (player.auctionPrice ?? 0), 0))}
                    {settings.maxPurse > 0 ? ` of ${csp(settings.maxPurse)}` : ""}
                  </span>
                </header>
                <div className="p-3">
                  {showNames && squad.length > 0 ? (
                    <div className={tileGrid}>
                      {squad.map((player) => (
                        <PlayerTile key={player.id} player={player} marks={marks} />
                      ))}
                    </div>
                  ) : (
                    <p className="px-1 py-4 font-serif text-lg">
                      {squad.length === 0
                        ? "No player placed yet."
                        : `${squad.length} placed. Names stay with the organisers until the list is published.`}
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
              <p className="px-1 py-4 font-serif text-lg">{pool.length === 0 ? "The pool is empty." : `${pool.length} names are with the organisers.`}</p>
            ) : pool.length === 0 ? (
              <p className="px-1 py-4 font-serif text-lg">The pool is empty.</p>
            ) : (
              <div className={tileGrid}>
                {pool.map((player) => (
                  <PlayerTile key={player.id} player={player} marks={marks} />
                ))}
              </div>
            )}
          </div>
        </section>
      </Frame>
    </>
  );
}
