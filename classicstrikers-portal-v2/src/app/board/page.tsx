import { TeamLogo } from "@/components/team-logo";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { KeepAwake } from "@/components/keep-awake";
import { Frame, Opening } from "@/components/frame";
import { LotTimer } from "@/components/lot-timer";
import { QrCode } from "@/components/qr-code";
import { SoundToggle } from "@/components/sound";
import { LowPurse } from "@/components/low-purse";
import { StatusTag } from "@/components/stamp";
import { PlayerPhoto } from "@/components/player-photo";
import { groupColor, Stats } from "@/components/player-card";
import { purseLow, csp } from "@/lib/content";
import { getAuctionMarks, getBoard, getMedia, getSettings } from "@/lib/data";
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
  const [board, settings, origin, marks, sponsors] = await Promise.all([getBoard(), getSettings(), siteOrigin(), getAuctionMarks(), getMedia("sponsor")]);
  const player = board.player;
  const bid = Math.max(board.bid, settings.basePrice);
  return (
    <div className="hero-surface min-h-[80vh]">
      <AutoRefresh seconds={1.5} watchAuction />
      <KeepAwake />
      <Frame className="grid gap-10 py-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <p className="text-xs tracking-[0.3em] text-(--hero-accent) uppercase">
            {settings.clubName} · {board.auction?.name ?? "Live auction"} · Base price {csp(settings.basePrice)}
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
              {board.group ? (
                <p className="flex w-fit items-stretch border-2 border-[#d4a72c] font-display tracking-[0.2em] uppercase" aria-label={`Auction group ${board.group.name}`}>
                  <span className="px-2 py-1 text-xs text-[#d4a72c] sm:text-sm xl:text-xl">Auction group</span>
                  <span className="bg-[#d4a72c] px-3 py-1 text-lg text-[#1c1412] sm:text-2xl xl:text-4xl">{board.group.name}</span>
                </p>
              ) : null}
              <h1 className="font-serif text-4xl leading-tight sm:text-7xl xl:text-8xl">{player.fullName}</h1>
              <p className="text-base tracking-[0.12em] text-(--hero-accent) uppercase sm:text-xl xl:text-3xl">
                {player.role} · {player.batting} bat · {player.battingOrder}
              </p>
              {player.bowling ? <p className="hidden text-lg text-[#f7f1e6]/80 sm:block">{player.bowling}</p> : null}
              <div className="grid grid-cols-2 items-end gap-4 sm:gap-6">
                <div>
                  <p className="text-xs tracking-[0.3em] text-(--hero-accent) uppercase sm:text-sm">Current bid</p>
                  <p className="font-display text-[clamp(1.75rem,9vw,3rem)] whitespace-nowrap sm:text-6xl xl:text-7xl">{csp(bid)}</p>
                  {marks.topId === player.id ? <StatusTag kind="highest" className="mt-2" /> : null}
                </div>
                {board.timer ? <LotTimer remainingMs={board.timer.remainingMs} totalMs={board.timer.totalMs} /> : null}
              </div>
              <div className="bg-[#f7f1e6]/10 p-4 text-[#f7f1e6] xl:scale-110 xl:origin-left [&_dt]:text-(--hero-accent)">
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
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 className="flex items-center gap-3 font-display text-2xl tracking-[0.14em] uppercase xl:text-4xl" style={{ borderLeft: `8px solid ${groupColor(side.id)}`, paddingLeft: "0.75rem" }}>
                  <TeamLogo id={side.logoId} name={side.name} className="size-9 xl:size-14" />
                  {side.name}
                </h2>
                {purseLow(side.spent, settings.maxPurse) ? <LowPurse left={Math.max(0, settings.maxPurse - side.spent)} /> : null}
                <p className="text-sm whitespace-nowrap text-(--hero-accent)">
                  {side.players.length}
                  {settings.maxSquad > 0 ? `/${settings.maxSquad}` : ""} {side.players.length === 1 ? "player" : "players"} · {csp(side.spent)}
                  {settings.maxPurse > 0 ? ` · ${csp(Math.max(0, settings.maxPurse - side.spent))} left` : ""}
                </p>
              </div>
              <ul className="mt-3 grid gap-2">
                {side.players.length === 0 ? <li className="text-[#f7f1e6]/85">No players yet.</li> : null}
                {side.players.map((item) => (
                  <li key={item.id} className="flex items-center gap-3">
                    <PlayerPhoto id={item.id} name={item.fullName} version={item.photoV} className="aspect-[4/5] w-9 shrink-0 text-xs" />
                    <span className="flex-1 xl:text-xl">{item.fullName}</span>
                    <span className="font-display">{csp(item.auctionPrice ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
        {sponsors.length > 0 ? (
          <section aria-label="Sponsors" className="grid gap-3">
            <p className="text-center text-xs tracking-[0.3em] text-(--hero-accent) uppercase">Our sponsors</p>
            <ul className="flex flex-wrap items-center justify-center gap-4">
              {sponsors.map((sponsor) => (
                <li key={sponsor.id} className="bg-[#f7f1e6] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/media/${sponsor.id}`} alt={sponsor.title || "Sponsor"} className="h-12 w-auto max-w-40 object-contain xl:h-20 xl:max-w-64" />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </Frame>
    </div>
  );
}
