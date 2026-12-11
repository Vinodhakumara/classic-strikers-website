import { TeamLogo } from "@/components/team-logo";
import { groupColor } from "@/components/player-card";
import { formatDateOnly } from "@/lib/content";
import type { MatchItem, Series } from "@/lib/data";

function lastAndNext(matches: MatchItem[]) {
  const done = matches.filter((match) => match.status === "completed");
  const upcoming = matches.filter((match) => match.status !== "completed");
  return { last: done[done.length - 1], next: upcoming[0] };
}

export function Scoreboard({
  series,
  season,
  matches = [],
  placed,
}: {
  series: Series;
  season: string;
  matches?: MatchItem[];
  placed?: Record<number, { count: number; spent: number }>;
}) {
  const { last, next } = lastAndNext(matches);
  const leader = series.sides[0].wins === series.sides[1].wins ? null : series.sides[0].wins > series.sides[1].wins ? series.sides[0].id : series.sides[1].id;
  return (
    <section className="grid gap-4" aria-labelledby="series-card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="series-card" className="font-display text-sm tracking-[0.22em] text-primary uppercase">
          Tournament table
        </h2>
        {season ? <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">{season}</p> : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {series.sides.map((side) => (
          <div
            key={side.id}
            className="relative overflow-hidden border-2 border-foreground bg-card p-5"
            style={{ borderTop: `8px solid ${groupColor(side.id)}` }}
          >
            {leader === side.id ? (
              <span className="absolute top-3 right-3 bg-[#1c1412] px-2 py-1 text-xs tracking-[0.2em] text-[#f7f1e6] uppercase">Leading</span>
            ) : null}
            <div className="flex items-center gap-3">
              <TeamLogo id={side.logoId} name={side.name} className="size-12 border border-foreground/15 bg-muted" />
              <h3 className="font-serif text-2xl">{side.name}</h3>
            </div>
            {side.note ? <p className="text-sm text-muted-foreground">{side.note}</p> : null}
            <p className="mt-3 font-display text-7xl leading-none tabular-nums">{side.wins}</p>
            <p className="mt-1 text-xs tracking-[0.18em] text-muted-foreground uppercase">{side.wins === 1 ? "win" : "wins"}</p>
            {placed?.[side.id] ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {placed[side.id].count} placed · {placed[side.id].spent.toLocaleString("en-IN")} CSP spent
              </p>
            ) : null}
          </div>
        ))}
      </div>
      <p className="border-l-4 border-primary bg-card px-4 py-3 font-serif text-lg">{series.summary}</p>
      {last || next ? (
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {last ? (
            <div className="border border-foreground/15 bg-card p-3">
              <dt className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Last result</dt>
              <dd className="mt-1 font-serif text-lg">
                {last.label}:{" "}
                {last.winnerTeamId === 1 ? `${series.sides[0].name} won` : last.winnerTeamId === 2 ? `${series.sides[1].name} won` : "level"}
              </dd>
            </div>
          ) : null}
          {next ? (
            <div className="border border-foreground/15 bg-card p-3">
              <dt className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Next match</dt>
              <dd className="mt-1 font-serif text-lg">
                {next.label}
                {next.playedOn ? ` · ${formatDateOnly(next.playedOn)}` : ""}
                {next.venue ? ` · ${next.venue}` : ""}
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </section>
  );
}
