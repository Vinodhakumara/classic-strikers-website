import Link from "next/link";
import type { Series } from "@/lib/data";
import type { LiveMatch } from "@/lib/live";

export function LiveScore({ match, series }: { match: LiveMatch; series: Series }) {
  const names: Record<number, string> = { 1: series.sides[0].name, 2: series.sides[1].name };
  const other = 3 - match.firstTeam;
  const rows = [
    { team: match.firstTeam, score: match.scores[1], active: match.innings === 1 },
    { team: other, score: match.scores[2], active: match.innings === 2 },
  ];
  const current = match.scores[match.innings];
  return (
    <article className="grid gap-3 border-2 border-foreground bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-2xl">{match.label}</h2>
        <span className="inline-flex items-center gap-2 bg-destructive px-2 py-1 text-xs font-bold tracking-[0.18em] text-white uppercase dark:text-[#1c1412]">
          <span className="size-2 animate-pulse rounded-full bg-white dark:bg-[#1c1412]" aria-hidden="true" />
          {match.finished ? "Result" : "Live"}
        </span>
      </div>
      {match.venue ? <p className="text-sm text-muted-foreground">{match.venue}</p> : null}
      <div className="grid gap-2">
        {rows.map((row) => (
          <p key={row.team} className={`flex items-baseline justify-between gap-3 border-l-4 px-3 py-2 ${row.active && !match.finished ? "border-primary bg-primary/10" : "border-foreground/20"}`}>
            <span className="font-serif text-xl">{names[row.team]}</span>
            <span className="font-display text-3xl tabular-nums">
              {row.score.runs}/{row.score.wickets} <span className="text-base text-muted-foreground">({row.score.overs}{match.overs ? `/${match.overs}` : ""})</span>
            </span>
          </p>
        ))}
      </div>
      {match.finished ? (
        <p className="text-lg font-semibold">{match.result}</p>
      ) : match.innings === 2 && match.target != null ? (
        <p className="text-base font-semibold">
          {names[match.battingTeam]} need {match.need} to win{match.ballsLeft != null ? ` from ${match.ballsLeft} balls` : ""}.
        </p>
      ) : null}
      <p className="text-sm">
        <span className="text-muted-foreground">This over: </span>
        <span className="font-mono tracking-wider">{current.thisOver.length > 0 ? current.thisOver.join("  ") : "-"}</span>
      </p>
    </article>
  );
}

export function LiveBanner({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <Link href="/live" className="flex items-center justify-center gap-3 bg-destructive px-4 py-2 text-sm font-semibold text-white dark:text-[#1c1412]">
      <span className="size-2 animate-pulse rounded-full bg-white dark:bg-[#1c1412]" aria-hidden="true" />
      {count === 1 ? "A match is live now. Follow the score" : `${count} matches are live now. Follow the scores`}
    </Link>
  );
}
