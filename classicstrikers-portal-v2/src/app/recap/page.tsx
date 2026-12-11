import Link from "next/link";
import { Suspense } from "react";
import { Frame, Opening, PageHero } from "@/components/frame";
import { PrintButton } from "@/components/print-button";
import { WhatsAppShare } from "@/components/share";
import { csp } from "@/lib/content";
import { getLeaders, getMatches, getRoster, getSeries, getSettings, oversText } from "@/lib/data";

export const metadata = { title: "Season recap" };

export default function RecapPage() {
  return (
    <Suspense fallback={<Opening label="Season recap" />}>
      <RecapBody />
    </Suspense>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="border border-foreground/25 bg-card p-4">
      <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 font-display text-3xl tabular-nums">{value}</p>
      {note ? <p className="mt-1 text-sm text-muted-foreground">{note}</p> : null}
    </div>
  );
}

async function RecapBody() {
  const [settings, series, matches, leaders, roster] = await Promise.all([getSettings(), getSeries(), getMatches(), getLeaders(), getRoster()]);
  const sold = roster.filter((player) => player.status === "sold" && player.auctionPrice != null);
  const spent = sold.reduce((sum, player) => sum + (player.auctionPrice ?? 0), 0);
  const priciest = [...sold].sort((a, b) => (b.auctionPrice ?? 0) - (a.auctionPrice ?? 0))[0];
  const completed = matches.filter((match) => match.status === "completed");
  const [first, second] = series.sides;
  const leader = first.wins === second.wins ? null : first.wins > second.wins ? first : second;
  const topBat = [...leaders].sort((a, b) => b.runs - a.runs).filter((row) => row.runs > 0).slice(0, 3);
  const topBowl = [...leaders].sort((a, b) => b.wickets - a.wickets || a.conceded - b.conceded).filter((row) => row.wickets > 0).slice(0, 3);
  const motm = completed.filter((match) => match.motmId && match.motmName);
  const named = settings.rosterPublic;
  return (
    <>
      <PageHero eyebrow={settings.seasonName} title="Season recap" lede="The tournament so far, in numbers." />
      <Frame className="grid gap-8 py-10">
        <div className="flex flex-wrap gap-2 print:hidden">
          <WhatsAppShare path="/recap" text={`${settings.clubName} season recap:`} label="Share on WhatsApp" />
          <PrintButton />
        </div>
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Tile label="Players" value={String(roster.length)} />
          <Tile label="Matches played" value={`${completed.length}/${matches.length}`} />
          <Tile label={leader ? "Leading" : "Series"} value={leader ? leader.name : "Level"} note={`${first.name} ${first.wins} - ${second.wins} ${second.name}`} />
          <Tile label="Sold in the auction" value={String(sold.length)} note={sold.length > 0 ? `${csp(spent)} in total` : undefined} />
        </section>
        {named && priciest ? (
          <section className="border-2 border-foreground bg-card p-5">
            <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Most expensive player</p>
            <p className="mt-1 font-serif text-3xl">
              <Link href={`/players/${priciest.id}`} className="hover:text-primary">
                {priciest.fullName}
              </Link>{" "}
              <span className="font-display text-primary">{csp(priciest.auctionPrice ?? 0)}</span>
            </p>
          </section>
        ) : null}
        {named ? (
        <section className="grid gap-6 md:grid-cols-2">
          <div className="border border-foreground bg-card">
            <h2 className="bg-primary px-4 py-2 font-display text-lg tracking-[0.14em] text-primary-foreground uppercase">Top run-scorers</h2>
            {topBat.length === 0 ? <p className="px-4 py-4">No scores yet.</p> : null}
            {topBat.map((row, index) => (
              <p key={row.player.id} className="flex justify-between gap-3 border-t border-foreground/10 px-4 py-2 first:border-t-0">
                <span>
                  {index + 1}. {row.player.fullName}
                </span>
                <span className="tabular-nums">{row.runs} runs</span>
              </p>
            ))}
          </div>
          <div className="border border-foreground bg-card">
            <h2 className="bg-primary px-4 py-2 font-display text-lg tracking-[0.14em] text-primary-foreground uppercase">Top wicket-takers</h2>
            {topBowl.length === 0 ? <p className="px-4 py-4">No wickets yet.</p> : null}
            {topBowl.map((row, index) => (
              <p key={row.player.id} className="flex justify-between gap-3 border-t border-foreground/10 px-4 py-2 first:border-t-0">
                <span>
                  {index + 1}. {row.player.fullName}
                </span>
                <span className="tabular-nums">
                  {row.wickets} for {row.conceded} ({oversText(row.ballsBowled)} ov)
                </span>
              </p>
            ))}
          </div>
        </section>
        ) : null}
        {named && motm.length > 0 ? (
          <section>
            <h2 className="font-serif text-2xl">Men of the match</h2>
            <ul className="mt-3 grid gap-2">
              {motm.map((match) => (
                <li key={match.id} className="flex justify-between gap-3 border border-foreground/15 bg-card px-4 py-2">
                  <span>{match.label}</span>
                  <span className="font-medium">{match.motmName}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </Frame>
    </>
  );
}
