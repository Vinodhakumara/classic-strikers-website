import { TeamLogo } from "@/components/team-logo";
import Link from "next/link";
import { Suspense } from "react";
import { groupColor } from "@/components/player-card";
import { ClubLink, Frame, Opening, PageHero } from "@/components/frame";
import { Prose } from "@/components/prose";
import { WhatsAppShare } from "@/components/share";
import { Scoreboard } from "@/components/scoreboard";
import { formatDateOnly } from "@/lib/content";
import { block, getBlocks, getMatches, getSeries, getSettings } from "@/lib/data";

export const metadata = { title: "Tournament" };

export default function TournamentPage() {
  return (
    <Suspense fallback={<Opening label="Tournament" />}>
      <TournamentBody />
    </Suspense>
  );
}

async function TournamentBody() {
  const [settings, blocks, series, matches] = await Promise.all([
    getSettings(),
    getBlocks(),
    getSeries(),
    getMatches(),
  ]);
  const rules = block(blocks, "rules", "Tournament format", "");
  const [first, second] = series.sides;

  return (
    <>
    <PageHero eyebrow={settings.seasonName} title="One club. Two groups. Most wins." lede="Fixtures, results and the table for this tournament." />
    <Frame className="grid gap-10 py-10">
      <Scoreboard series={series} season="" matches={matches} />
      <section>
        <h2 className="font-serif text-3xl">{rules.title}</h2>
        <Prose text={rules.body} className="mt-4 max-w-3xl space-y-4 font-serif text-lg leading-relaxed" />
      </section>
      <section className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-3xl">The card</h2>
          <div className="flex flex-wrap gap-2">
            {matches.length > 0 ? (
              <>
            <a href="/fixtures.ics" className="inline-flex h-10 items-center border border-foreground/25 bg-card px-4 text-sm font-medium hover:bg-muted">
              Add fixtures to my calendar
            </a>
            <a href="/tournament/print" className="inline-flex h-10 items-center border border-foreground/25 bg-card px-4 text-sm font-medium hover:bg-muted">
              Printable version
            </a>
            <WhatsAppShare path="/tournament" text="Classic Strikers fixtures and results:" label="Share on WhatsApp" />
              </>
            ) : null}
            <ClubLink href="/leaderboard" tone="ghost">
              Leaderboard
            </ClubLink>
          </div>
        </div>
        {matches.length === 0 ? (
          <p className="mt-4 border border-foreground/15 bg-card px-4 py-6 font-serif text-lg">
            No matches on the card yet. They appear here when the club organisers add them.
          </p>
        ) : (
          <>
          <ul className="mt-4 grid gap-3 md:hidden">
            {matches.map((match) => (
              <li key={match.id} className="grid gap-2 border border-foreground/25 bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="flex items-center gap-3 font-serif text-lg leading-snug">
                    <TeamLogo id={match.logoId} name={match.label} className="size-12 border border-foreground/15 bg-muted" />
                    {match.label}
                  </p>
                  <span
                    className="shrink-0 px-2 py-0.5 text-xs font-semibold tracking-[0.08em] uppercase"
                    style={
                      match.status === "completed" && match.winnerTeamId != null
                        ? { backgroundColor: groupColor(match.winnerTeamId), color: "#1c1412" }
                        : { border: "1px solid currentColor" }
                    }
                  >
                    {resultLine(match.status, match.winnerTeamId, first.name, second.name)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {formatDateOnly(match.playedOn)}
                  {match.venue ? ` · ${match.venue}` : ""}
                </p>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div className={match.winnerTeamId === 1 ? "font-semibold" : ""}>
                    <dt className="text-xs text-muted-foreground">{first.name}</dt>
                    <dd className="tabular-nums">{match.team1Score || "—"}</dd>
                  </div>
                  <div className={match.winnerTeamId === 2 ? "font-semibold" : ""}>
                    <dt className="text-xs text-muted-foreground">{second.name}</dt>
                    <dd className="tabular-nums">{match.team2Score || "—"}</dd>
                  </div>
                </dl>
                {match.motmName && settings.rosterPublic ? (
                  <p className="text-sm text-muted-foreground">
                    Player of the match:{" "}
                    <Link href={`/players/${match.motmId}`} className="font-medium text-foreground underline underline-offset-4">
                      {match.motmName}
                    </Link>{" "}
                    <a href={`/share/motm/${match.id}`} target="_blank" rel="noopener" className="underline underline-offset-4">
                      (picture card)
                    </a>
                  </p>
                ) : null}
                {match.summary ? <p className="text-sm text-muted-foreground">{match.summary}</p> : null}
              </li>
            ))}
          </ul>
          <div className="mt-4 hidden overflow-x-auto border border-foreground md:block">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="bg-primary text-primary-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Match</th>
                  <th className="px-3 py-2 font-medium">When</th>
                  <th className="px-3 py-2 font-medium"><span className="flex items-center gap-2"><TeamLogo id={first.logoId} name={first.name} className="size-6" />{first.name}</span></th>
                  <th className="px-3 py-2 font-medium"><span className="flex items-center gap-2"><TeamLogo id={second.logoId} name={second.name} className="size-6" />{second.name}</span></th>
                  <th className="px-3 py-2 font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((match) => (
                  <tr key={match.id} className="border-t border-foreground/15 bg-card align-top">
                    <th scope="row" className="px-3 py-3 font-serif text-base font-normal">
                      <span className="flex items-center gap-3">
                        <TeamLogo id={match.logoId} name={match.label} className="size-12 border border-foreground/15 bg-muted" />
                        <span>
                          {match.label}
                          {match.venue ? <span className="mt-1 block font-sans text-xs text-muted-foreground">{match.venue}</span> : null}
                        </span>
                      </span>
                    </th>
                    <td className="px-3 py-3">{formatDateOnly(match.playedOn)}</td>
                    <td className={`px-3 py-3 tabular-nums ${match.winnerTeamId === 1 ? "font-semibold" : ""}`}>{match.team1Score || "—"}</td>
                    <td className={`px-3 py-3 tabular-nums ${match.winnerTeamId === 2 ? "font-semibold" : ""}`}>{match.team2Score || "—"}</td>
                    <td className="px-3 py-3">
                      <span
                        className="inline-block px-2 py-0.5 text-xs font-semibold tracking-[0.08em] uppercase"
                        style={
                          match.status === "completed" && match.winnerTeamId != null
                            ? { backgroundColor: groupColor(match.winnerTeamId), color: "#1c1412" }
                            : { border: "1px solid currentColor" }
                        }
                      >
                        {resultLine(match.status, match.winnerTeamId, first.name, second.name)}
                      </span>
                      {match.motmName && settings.rosterPublic ? (
                        <span className="mt-1.5 block text-xs text-muted-foreground">
                          Player of the match:{" "}
                          <Link href={`/players/${match.motmId}`} className="font-medium text-foreground underline underline-offset-4">
                            {match.motmName}
                          </Link>{" "}
                          <a href={`/share/motm/${match.id}`} target="_blank" rel="noopener" className="underline underline-offset-4">
                            (picture card)
                          </a>
                        </span>
                      ) : null}
                      {match.summary ? <span className="mt-1 block text-muted-foreground">{match.summary}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>
    </Frame>
    </>
  );
}

function resultLine(status: string, winner: number | null, first: string, second: string): string {
  if (status !== "completed") return "To be played";
  if (winner === 1) return `${first} won`;
  if (winner === 2) return `${second} won`;
  return "Level";
}
