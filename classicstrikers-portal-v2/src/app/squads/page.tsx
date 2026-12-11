import { TeamLogo } from "@/components/team-logo";
import { Suspense } from "react";
import { Bar } from "@/components/bars";
import { ClubLink, Frame, Opening, PageHero } from "@/components/frame";
import { groupColor } from "@/components/player-card";
import { PlayerPhoto } from "@/components/player-photo";
import { PrintButton } from "@/components/print-button";
import Link from "next/link";
import { csp } from "@/lib/content";
import { getBoard, getSettings } from "@/lib/data";

export const metadata = { title: "Group squads" };

export default function SquadsPage() {
  return (
    <Suspense fallback={<Opening label="Group squads" />}>
      <SquadsBody />
    </Suspense>
  );
}

async function SquadsBody() {
  const [settings, board] = await Promise.all([getSettings(), getBoard()]);
  return (
    <>
      <PageHero
        eyebrow={settings.seasonName}
        title="Group squads"
        lede="Who is in Group A and Group B, what each group has spent, and how many places are left."
      />
      <Frame className="grid gap-6 py-10 lg:grid-cols-2">
        {!settings.rosterPublic ? (
          <p className="font-serif text-xl lg:col-span-2">The organisers have not published the squads yet. Check back soon.</p>
        ) : (
          board.sides.map((side) => {
            const captains = side.players.filter((player) => player.isCaptain);
            const left = settings.maxPurse > 0 ? Math.max(0, settings.maxPurse - side.spent) : null;
            return (
              <section key={side.id} className="border-2 border-foreground bg-card">
                <header className="flex items-center justify-between gap-3 bg-[#1c1412] px-4 py-3 text-[#f7f1e6] print:border-b print:border-black print:bg-white print:text-black" style={{ borderTop: `6px solid ${groupColor(side.id)}` }}>
                  <h2 className="flex items-center gap-3 font-display text-2xl tracking-[0.14em] uppercase">
                    <TeamLogo id={side.logoId} name={side.name} className="size-10" />
                    {side.name}
                  </h2>
                  <span className="text-sm tabular-nums">
                    {side.players.length}
                    {settings.maxSquad > 0 ? ` of ${settings.maxSquad}` : ""} {side.players.length === 1 ? "player" : "players"}
                  </span>
                </header>
                <div className="grid gap-4 p-4">
                  <dl className="grid grid-cols-3 gap-3 text-center">
                    <div className="border border-foreground/15 p-3">
                      <dt className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Spent</dt>
                      <dd className="font-display text-2xl tabular-nums">{csp(side.spent)}</dd>
                    </div>
                    <div className="border border-foreground/15 p-3">
                      <dt className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Left</dt>
                      <dd className="font-display text-2xl tabular-nums">{left == null ? "No limit" : csp(left)}</dd>
                    </div>
                    <div className="border border-foreground/15 p-3">
                      <dt className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Places</dt>
                      <dd className="font-display text-2xl tabular-nums">
                        {settings.maxSquad > 0 ? Math.max(0, settings.maxSquad - side.players.length) : "Open"}
                      </dd>
                    </div>
                  </dl>
                  {settings.maxPurse > 0 ? <Bar value={side.spent} max={settings.maxPurse} /> : null}
                  <a href={`/share/squad/${side.id}`} target="_blank" rel="noopener" className="w-fit text-sm underline underline-offset-4 print:hidden">
                    Open the squad poster to share
                  </a>
                  {captains.length > 0 ? (
                    <p className="text-sm">
                      <span className="text-muted-foreground">Captain: </span>
                      {captains.map((captain) => captain.fullName).join(", ")}
                    </p>
                  ) : null}
                  {side.players.length === 0 ? (
                    <p className="font-serif text-lg">No player placed in this group yet.</p>
                  ) : (
                    <ul className="grid gap-2">
                      {[...side.players]
                        .sort((a, b) => Number(b.isCaptain) - Number(a.isCaptain) || (b.auctionPrice ?? 0) - (a.auctionPrice ?? 0))
                        .map((player) => (
                          <li key={player.id} className="flex items-center gap-3 border-t border-foreground/10 pt-2 first:border-t-0 first:pt-0">
                            <PlayerPhoto id={player.id} name={player.fullName} version={player.photoV} className="aspect-[4/5] w-10 shrink-0 text-sm" />
                            <span className="min-w-0 flex-1">
                              <Link href={`/players/${player.id}`} className="block truncate font-serif text-lg hover:text-primary">
                                {player.fullName}
                                {player.isCaptain ? <span className="ml-2 bg-[#d4a72c] px-1.5 py-0.5 font-display text-xs text-[#1c1412]">C</span> : null}
                              </Link>
                              <span className="text-xs text-muted-foreground">{player.role}</span>
                            </span>
                            <span className="font-display text-xl tabular-nums">{csp(player.auctionPrice ?? 0)}</span>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              </section>
            );
          })
        )}
        <div className="flex flex-wrap gap-3 lg:col-span-2 print:hidden">
          <ClubLink href="/auction" tone="ghost">
            Back to the auction
          </ClubLink>
          {settings.rosterPublic ? <PrintButton /> : null}
        </div>
      </Frame>
    </>
  );
}
