import { Star, Target, Zap } from "lucide-react";
import Link from "next/link";
import type { AuctionMarks, PlayerStats, PublicPlayer } from "@/lib/data";
import { CornerRibbon, StatusTag } from "@/components/stamp";
import { PlayerPhoto } from "@/components/player-photo";
import { csp } from "@/lib/content";

export function statChips(stats: PlayerStats): { label: string; value: string }[] {
  const list: { label: string; value: string | null }[] = [
    { label: "Matches", value: stats.matches == null ? null : String(stats.matches) },
    { label: "Runs", value: stats.runs == null ? null : String(stats.runs) },
    { label: "HS", value: stats.highScore || null },
    { label: "Avg", value: stats.battingAvg == null ? null : String(stats.battingAvg) },
    { label: "SR", value: stats.strikeRate == null ? null : String(stats.strikeRate) },
    { label: "Wkts", value: stats.wickets == null ? null : String(stats.wickets) },
    { label: "Econ", value: stats.economy == null ? null : String(stats.economy) },
    { label: "Best", value: stats.bestBowling || null },
  ];
  return list.filter((item): item is { label: string; value: string } => item.value !== null);
}

export function Stats({ stats }: { stats: PlayerStats }) {
  const chips = statChips(stats);
  if (chips.length === 0) return <p className="text-sm text-muted-foreground">No CricHeroes stats given.</p>;
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-2">
      {chips.map((chip) => (
        <div key={chip.label}>
          <dt className="text-xs tracking-[0.16em] text-muted-foreground uppercase">{chip.label}</dt>
          <dd className="font-display text-lg leading-tight tabular-nums">{chip.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function groupColor(teamId: number | null | undefined): string {
  return teamId === 2 ? "var(--group-2)" : "var(--group-1)";
}

function RoleIcon({ role, className }: { role: string; className?: string }) {
  if (role === "Bowler") return <Target className={className} aria-hidden="true" />;
  if (role === "All-rounder") return <Star className={className} aria-hidden="true" />;
  return <Zap className={className} aria-hidden="true" />;
}

export function PlayerTile({
  player,
  group,
  showStats = true,
  marks,
}: {
  player: PublicPlayer;
  group?: string;
  showStats?: boolean;
  marks?: AuctionMarks;
}) {
  const sold = player.status === "sold" && player.auctionPrice != null;
  const top = marks?.topId === player.id;
  const onBlock = marks?.liveId === player.id && player.status === "registered";
  const accent = sold ? groupColor(player.teamId) : undefined;
  return (
    <article
      className={`relative flex h-full flex-col overflow-hidden border-2 bg-card shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md ${
        top ? "border-[#d4a72c] shadow-[0_0_0_3px_rgba(212,167,44,0.45)]" : onBlock ? "border-[#c0392b]" : "border-foreground/30"
      }`}
    >
      <div className="relative">
        <PlayerPhoto id={player.id} name={player.fullName} version={player.photoV} className="aspect-[4/5] w-full text-6xl" />
        <span className="absolute top-2 left-2 flex items-center gap-1 bg-[#1c1412]/85 px-2 py-1 text-xs tracking-[0.12em] text-[#f7f1e6] uppercase">
          <RoleIcon role={player.role} className="size-3.5" />
          {player.role}
        </span>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
        {sold ? (
          <span
            className="absolute right-0 bottom-0 flex items-baseline gap-1.5 px-3 py-1.5 font-display text-[#1c1412]"
            style={{ backgroundColor: accent }}
          >
            <span className="text-lg">{csp(player.auctionPrice ?? 0)}</span>
          </span>
        ) : null}
        <div className="pointer-events-none absolute top-10 left-2 flex flex-col items-start gap-1">
          {top ? <StatusTag kind="highest" amount={csp(marks?.topAmount ?? 0)} /> : null}
          {onBlock && !top ? <StatusTag kind="live" amount={csp(marks?.liveBid ?? 0)} /> : null}
        </div>
        {sold ? <CornerRibbon kind="sold" color={accent} /> : onBlock ? <CornerRibbon kind="live" /> : null}
        {group ? (
          <span className="absolute bottom-11 left-0 flex items-center gap-1.5 bg-[#1c1412]/90 px-2.5 py-1 text-xs tracking-[0.14em] text-[#f7f1e6] uppercase">
            <span className="size-2 rounded-full" style={{ backgroundColor: accent }} />
            {group}
          </span>
        ) : null}
      </div>
      <div className="grid flex-1 content-start gap-1 border-t-2 border-foreground/30 p-3">
        <h3 className="flex items-center gap-1.5 font-serif text-lg leading-tight">
          <Link href={`/players/${player.id}`} className="hover:text-primary hover:underline">
            {player.fullName}
          </Link>
          {player.isCaptain ? (
            <span className="grid size-5 shrink-0 place-items-center bg-[#d4a72c] font-display text-xs text-[#1c1412]" title="Captain">
              C
            </span>
          ) : null}
        </h3>
        <p className="text-sm text-muted-foreground">
          {player.batting} bat
          {player.battingOrder ? ` · ${player.battingOrder}` : ""}
        </p>
        {player.bowling ? <p className="text-sm text-muted-foreground">{player.bowling}</p> : null}
        {showStats ? (
          <div className="mt-2 border-t border-foreground/10 pt-2">
            <Stats stats={player.stats} />
          </div>
        ) : null}
      </div>
    </article>
  );
}

export const tileGrid = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4";
