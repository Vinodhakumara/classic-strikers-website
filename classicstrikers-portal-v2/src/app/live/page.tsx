import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { ClubLink, Frame, Opening, PageHero } from "@/components/frame";
import { LiveScore } from "@/components/live-score";
import { getSeries, getSettings } from "@/lib/data";
import { getLiveMatches } from "@/lib/live";

export const metadata = { title: "Live scores" };

export default function LivePage() {
  return (
    <Suspense fallback={<Opening label="Live scores" />}>
      <LiveBody />
    </Suspense>
  );
}

async function LiveBody() {
  const [settings, series, matches] = await Promise.all([getSettings(), getSeries(), getLiveMatches()]);
  return (
    <>
      <PageHero eyebrow={settings.seasonName} title="Live scores" lede="Ball by ball from the ground. This page updates by itself." />
      <AutoRefresh seconds={5} />
      <Frame className="grid gap-6 py-10">
        {matches.length === 0 ? (
          <div className="grid gap-4">
            <p className="font-serif text-xl">No match is live right now. The score appears here as soon as a match starts.</p>
            <div>
              <ClubLink href="/tournament" tone="ghost">
                See fixtures and results
              </ClubLink>
            </div>
          </div>
        ) : (
          matches.map((match) => <LiveScore key={match.id} match={match} series={series} />)
        )}
      </Frame>
    </>
  );
}
