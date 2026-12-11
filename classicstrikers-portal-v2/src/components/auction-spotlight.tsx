import Link from "next/link";
import { Frame } from "@/components/frame";
import { PlayerPhoto } from "@/components/player-photo";
import { StatusTag } from "@/components/stamp";
import { csp } from "@/lib/content";
import type { AuctionMarks, PublicPlayer } from "@/lib/data";

function Card({ title, player, amount, kind, note }: { title: string; player: PublicPlayer; amount: number; kind: "highest" | "live"; note: string }) {
  return (
    <article className={`relative grid grid-cols-[6rem_1fr] items-center gap-4 border-2 bg-card p-4 sm:grid-cols-[8rem_1fr] ${kind === "highest" ? "border-[#d4a72c]" : "border-[#c0392b]"}`}>
      <div className="relative">
        <PlayerPhoto id={player.id} name={player.fullName} version={player.photoV} className="aspect-[4/5] w-full text-4xl" />
      </div>
      <div className="grid min-w-0 gap-1">
        <p className="text-xs tracking-[0.24em] text-muted-foreground uppercase">{title}</p>
        <h3 className="truncate font-serif text-2xl leading-tight">
          <Link href={`/players/${player.id}`} className="hover:underline">
            {player.fullName}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">
          {player.role} · {player.batting} bat
        </p>
        <p className="font-display text-4xl text-primary tabular-nums">{csp(amount)}</p>
        <div className="mt-1 flex items-center gap-2">
          <StatusTag kind={kind} />
          <span className="text-xs text-muted-foreground">{note}</span>
        </div>
      </div>
    </article>
  );
}

export function AuctionSpotlight({ roster, marks, auctionName }: { roster: PublicPlayer[]; marks: AuctionMarks; auctionName: string }) {
  const live = marks.liveId ? roster.find((player) => player.id === marks.liveId) : undefined;
  const top = marks.topId ? roster.find((player) => player.id === marks.topId) : undefined;
  if (!live && !top) return null;
  return (
    <section className="mt-12" aria-label="Auction highlights">
      <Frame>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl tracking-[0.14em] uppercase">{auctionName || "Auction"}</h2>
          <Link href="/auction" className="text-sm underline underline-offset-4">
            Follow the auction
          </Link>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {live ? <Card title="On the block now" player={live} amount={marks.liveBid} kind="live" note="Bidding is open" /> : null}
          {top ? (
            <Card
              title="Highest bid so far"
              player={top}
              amount={marks.topAmount}
              kind="highest"
              note={marks.topLive ? "Still being bid on" : "Sold at this price"}
            />
          ) : null}
        </div>
      </Frame>
    </section>
  );
}
