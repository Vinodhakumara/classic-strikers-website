import Link from "next/link";
import { Suspense } from "react";
import { Frame, Opening, PageHero } from "@/components/frame";
import { Bar } from "@/components/bars";
import { PlayerPhoto } from "@/components/player-photo";
import { getLeaders, getSettings, oversText, type Leader } from "@/lib/data";

export const metadata = { title: "Leaderboard" };

export default function LeaderboardPage() {
  return (
    <Suspense fallback={<Opening label="Leaderboard" />}>
      <LeaderboardBody />
    </Suspense>
  );
}

function Board({ title, rows, value, extra }: { title: string; rows: Leader[]; value: (l: Leader) => number; extra: (l: Leader) => string }) {
  const max = rows.reduce((best, row) => Math.max(best, value(row)), 0);
  return (
    <section className="border border-foreground bg-card">
      <h2 className="bg-primary px-4 py-2 font-display text-lg tracking-[0.14em] text-primary-foreground uppercase">{title}</h2>
      {rows.length === 0 ? (
        <p className="px-4 py-6 font-serif text-lg">No scores yet.</p>
      ) : (
        <ol>
          {rows.map((row, index) => (
            <li key={row.player.id} className="flex items-center gap-3 border-t border-foreground/10 px-3 py-2 first:border-t-0">
              <span className="w-6 text-center font-display text-lg text-primary">{index + 1}</span>
              <PlayerPhoto id={row.player.id} name={row.player.fullName} version={row.player.photoV} className="aspect-[4/5] w-10 shrink-0 text-sm" />
              <span className="min-w-0 flex-1">
                <Link href={`/players/${row.player.id}`} className="block truncate font-serif text-lg hover:text-primary">
                  {row.player.fullName}
                </Link>
                <span className="block text-xs text-muted-foreground">{extra(row)}</span>
                <Bar value={value(row)} max={max} className="mt-1.5" />
              </span>
              <span className="font-display text-2xl tabular-nums">{value(row)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

async function LeaderboardBody() {
  const [leaders, settings] = await Promise.all([getLeaders(), getSettings()]);
  const runs = [...leaders].filter((l) => l.runs > 0).sort((a, b) => b.runs - a.runs || a.balls - b.balls).slice(0, 10);
  const wickets = [...leaders].filter((l) => l.wickets > 0).sort((a, b) => b.wickets - a.wickets || a.conceded - b.conceded).slice(0, 10);
  const value = [...leaders]
    .map((l) => ({ l, points: l.runs + l.wickets * 25 }))
    .filter((x) => x.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, 10)
    .map((x) => x.l);
  return (
    <>
      <PageHero eyebrow={settings.seasonName} title="Leaderboard" lede="Top performers across the tournament, from the scorecards the organisers records after each match." />
      <Frame className="grid gap-6 py-10 lg:grid-cols-3">
        <Board title="Most runs" rows={runs} value={(l) => l.runs} extra={(l) => `${l.matches} matches · ${l.balls} balls${l.balls > 0 ? ` · SR ${((l.runs / l.balls) * 100).toFixed(0)}` : ""}`} />
        <Board title="Most wickets" rows={wickets} value={(l) => l.wickets} extra={(l) => `${oversText(l.ballsBowled)} overs · ${l.conceded} runs${l.ballsBowled > 0 ? ` · Econ ${((l.conceded / l.ballsBowled) * 6).toFixed(1)}` : ""}`} />
        <Board title="Most valuable" rows={value} value={(l) => l.runs + l.wickets * 25} extra={(l) => `${l.runs} runs + ${l.wickets} wickets × 25`} />
      </Frame>
    </>
  );
}
