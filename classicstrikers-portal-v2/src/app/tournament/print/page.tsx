import { Suspense } from "react";
import { Frame, Opening } from "@/components/frame";
import { PrintButton } from "@/components/print-button";
import { formatDateOnly } from "@/lib/content";
import { getMatches, getSeries, getSettings } from "@/lib/data";

export const metadata = { title: "Printable fixtures and table" };

export default function PrintPage() {
  return (
    <Suspense fallback={<Opening label="Fixtures" />}>
      <PrintBody />
    </Suspense>
  );
}

async function PrintBody() {
  const [settings, series, matches] = await Promise.all([getSettings(), getSeries(), getMatches()]);
  const [first, second] = series.sides;
  const outcome = (winner: number | null, status: string) => (status !== "completed" ? "To be played" : winner === 1 ? `${first.name} won` : winner === 2 ? `${second.name} won` : "Level");
  return (
    <Frame className="grid gap-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.2em] text-muted-foreground uppercase">{settings.seasonName}</p>
          <h1 className="font-serif text-4xl">{settings.clubName}: fixtures and table</h1>
        </div>
        <PrintButton />
      </div>
      <table className="w-full max-w-md border border-foreground text-left text-sm">
        <thead className="bg-muted">
          <tr>
            <th className="px-3 py-2">Group</th>
            <th className="px-3 py-2">Wins</th>
          </tr>
        </thead>
        <tbody>
          {[first, second].map((side) => (
            <tr key={side.id} className="border-t border-foreground/25">
              <td className="px-3 py-2 font-medium">{side.name}</td>
              <td className="px-3 py-2 tabular-nums">{side.wins}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm">{series.summary}</p>
      {matches.length === 0 ? (
        <p className="font-serif text-lg">No matches on the card yet.</p>
      ) : (
        <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border border-foreground text-left text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="px-3 py-2">Match</th>
              <th className="px-3 py-2">When</th>
              <th className="px-3 py-2">Venue</th>
              <th className="px-3 py-2">{first.shortName || first.name}</th>
              <th className="px-3 py-2">{second.shortName || second.name}</th>
              <th className="px-3 py-2">Result</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((match) => (
              <tr key={match.id} className="border-t border-foreground/25 align-top">
                <td className="px-3 py-2 font-medium">{match.label}</td>
                <td className="px-3 py-2">{match.playedOn ? formatDateOnly(match.playedOn) : "To be fixed"}</td>
                <td className="px-3 py-2">{match.venue || "To be fixed"}</td>
                <td className="px-3 py-2 tabular-nums">{match.team1Score || "-"}</td>
                <td className="px-3 py-2 tabular-nums">{match.team2Score || "-"}</td>
                <td className="px-3 py-2">
                  {outcome(match.winnerTeamId, match.status)}
                  {match.summary ? <span className="block text-muted-foreground">{match.summary}</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </Frame>
  );
}
