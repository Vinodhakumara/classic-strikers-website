import { Suspense } from "react";
import { Frame, Opening, PageHero } from "@/components/frame";
import { getMedia, getSettings } from "@/lib/data";

export const metadata = { title: "Sponsors" };

export default function SponsorsPage() {
  return (
    <Suspense fallback={<Opening label="Sponsors" />}>
      <SponsorsBody />
    </Suspense>
  );
}

async function SponsorsBody() {
  const [settings, sponsors] = await Promise.all([getSettings(), getMedia("sponsor")]);
  return (
    <>
      <PageHero eyebrow={settings.seasonName} title="Our sponsors" lede="The people and businesses who back the club." />
      <Frame className="py-10">
        {sponsors.length === 0 ? (
          <p className="font-serif text-xl">Sponsors will be listed here once the club organisers add them.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {sponsors.map((sponsor) => {
              const inner = (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/media/${sponsor.id}`} alt={sponsor.title || "Sponsor"} loading="lazy" className="h-24 w-full object-contain" />
                  {sponsor.title ? <span className="text-center text-sm font-medium">{sponsor.title}</span> : null}
                </>
              );
              return (
                <li key={sponsor.id} className="border border-foreground/15 bg-card">
                  {sponsor.link ? (
                    <a href={sponsor.link} target="_blank" rel="noopener noreferrer nofollow" className="flex h-full flex-col items-center gap-2 p-4 hover:bg-muted">
                      {inner}
                    </a>
                  ) : (
                    <div className="flex h-full flex-col items-center gap-2 p-4">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Frame>
    </>
  );
}
