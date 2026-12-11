import { Suspense } from "react";
import { ClubLink, Frame, Opening, PageHero } from "@/components/frame";
import { RosterBrowser } from "@/components/roster-browser";
import { csp } from "@/lib/content";
import { getAuctionMarks, getRoster, getSeries, getSettings } from "@/lib/data";

export const metadata = { title: "Registered players" };

export default function PlayersPage() {
  return (
    <Suspense fallback={<Opening label="Players" />}>
      <PlayersBody />
    </Suspense>
  );
}

async function PlayersBody() {
  const [settings, roster, series, marks] = await Promise.all([getSettings(), getRoster(), getSeries(), getAuctionMarks()]);
  const placed = roster.filter((player) => player.status === "sold").length;

  return (
    <>
      <PageHero
        eyebrow={settings.seasonName}
        title="Registered players"
        lede={`${roster.length} registered${placed > 0 ? `, ${placed} placed in a group` : ""}. Auction base price ${csp(settings.basePrice)}.`}
      />
      <Frame className="grid gap-8 py-10">
        {!settings.rosterPublic ? (
          <p className="font-serif text-xl">The organisers have not published the player list yet. Check back soon.</p>
        ) : roster.length === 0 ? (
          <div className="grid justify-items-start gap-4">
            <p className="font-serif text-xl">Nobody has registered yet. Be the first on the list.</p>
            {settings.registrationOpen ? <ClubLink href="/register">Register as a player</ClubLink> : null}
          </div>
        ) : (
          <>
            <RosterBrowser players={roster} marks={marks} groups={series.sides.map((side) => ({ id: side.id, name: side.name }))} />
            <p className="text-sm text-muted-foreground">Mobile numbers and email addresses stay with the club organisers.</p>
          </>
        )}
      </Frame>
    </>
  );
}
