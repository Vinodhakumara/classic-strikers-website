import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ClubLink, Frame, Opening } from "@/components/frame";
import { Bars } from "@/components/bars";
import { PlayerPhoto } from "@/components/player-photo";
import { Stats } from "@/components/player-card";
import { CopyLink, WhatsAppShare } from "@/components/share";
import { idOk, csp } from "@/lib/content";
import { CspCard } from "@/components/csp-card";
import { getCspBalanceOf, getPlayerById, getPlayerMatchStats, getSeries, getSettings, oversText } from "@/lib/data";

export const metadata = { title: "Player" };

export default function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Opening label="Player" />}>
      <PlayerBody params={params} />
    </Suspense>
  );
}

async function PlayerBody({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!idOk(id)) notFound();
  const player = await getPlayerById(id);
  if (!player) notFound();
  const [settings, series] = await Promise.all([getSettings(player.tournamentId), getSeries(player.tournamentId)]);
  if (!settings.rosterPublic) notFound();
  const [rows, balance] = await Promise.all([getPlayerMatchStats(id), getCspBalanceOf(id)]);
  const group = series.sides.find((side) => side.id === player.teamId)?.name;
  const total = rows.reduce(
    (sum, row) => ({ runs: sum.runs + row.runs, balls: sum.balls + row.balls, wickets: sum.wickets + row.wickets, conceded: sum.conceded + row.runsConceded, bowled: sum.bowled + row.ballsBowled }),
    { runs: 0, balls: 0, wickets: 0, conceded: 0, bowled: 0 },
  );
  const path = `/players/${player.id}`;
  return (
    <Frame className="grid gap-8 py-10 md:grid-cols-[18rem_1fr]">
      <PlayerPhoto id={player.id} name={player.fullName} version={player.photoV} className="aspect-[4/5] w-full max-w-72 border border-foreground/20 text-7xl" />
      <div className="grid content-start gap-5">
        <div>
          <p className="text-xs tracking-[0.22em] text-primary uppercase">{player.role}</p>
          <h1 className="mt-1 font-serif text-5xl">{player.fullName}</h1>
          <p className="mt-2 text-muted-foreground">
            {player.batting} bat · {player.battingOrder}
            {player.bowling ? ` · ${player.bowling}` : ""}
          </p>
          {group ? (
            <p className="mt-3 inline-block bg-primary px-3 py-1 text-sm tracking-[0.1em] text-primary-foreground uppercase">
              {group}
              {player.auctionPrice != null ? ` · ${csp(player.auctionPrice)}` : ""}
            </p>
          ) : null}
          {player.status === "sold" ? (
            <p className="mt-3">
              <a href={`/share/sold/${player.id}`} target="_blank" rel="noopener" className="text-sm underline underline-offset-4">
                Open the picture card to share on Instagram or WhatsApp
              </a>
            </p>
          ) : null}
        </div>
        <CspCard balance={balance ?? 0} />
        <section className="border border-foreground/15 bg-card p-4">
          <h2 className="font-serif text-2xl">CricHeroes stats</h2>
          <div className="mt-3">
            <Stats stats={player.stats} />
          </div>
          {player.stats.profile ? (
            <a href={player.stats.profile} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-block text-sm underline underline-offset-4">
              Open CricHeroes profile
            </a>
          ) : null}
        </section>
        <section className="border border-foreground/15 bg-card p-4">
          <h2 className="font-serif text-2xl">In this tournament</h2>
          {rows.length === 0 ? (
            <p className="mt-2 text-muted-foreground">No scorecard recorded yet.</p>
          ) : (
            <div className="mt-3 grid gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Bars title="Runs per match" items={rows.map((row) => ({ label: row.matchLabel, value: row.runs }))} />
                <Bars title="Wickets per match" items={rows.map((row) => ({ label: row.matchLabel, value: row.wickets }))} />
              </div>
              <div className="overflow-x-auto">
              <table className="w-full min-w-[28rem] text-left text-sm">
                <thead className="text-xs tracking-[0.12em] text-muted-foreground uppercase">
                  <tr>
                    <th className="py-1 font-medium">Match</th>
                    <th className="py-1 font-medium">Batting</th>
                    <th className="py-1 font-medium">Bowling</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.matchId} className="border-t border-foreground/10">
                      <td className="py-2">{row.matchLabel}</td>
                      <td className="py-2 tabular-nums">{row.balls > 0 || row.runs > 0 ? `${row.runs} (${row.balls})` : "-"}</td>
                      <td className="py-2 tabular-nums">{row.ballsBowled > 0 ? `${row.wickets}/${row.runsConceded} in ${oversText(row.ballsBowled)}` : "-"}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-foreground font-semibold">
                    <td className="py-2">Total</td>
                    <td className="py-2 tabular-nums">{total.runs} ({total.balls})</td>
                    <td className="py-2 tabular-nums">{total.wickets}/{total.conceded} in {oversText(total.bowled)}</td>
                  </tr>
                </tbody>
              </table>
              </div>
            </div>
          )}
        </section>
        <div className="flex flex-wrap gap-2">
          <ClubLink href="/players" tone="ghost">
            All players
          </ClubLink>
          <CopyLink path={path} label="Copy player link" />
          <WhatsAppShare path={path} text={`${player.fullName} - Classic Strikers:`} />
        </div>
      </div>
    </Frame>
  );
}
