import Link from "next/link";
import { Frame } from "@/components/frame";
import { PushButton } from "@/components/push-button";
import { ThemedLogo } from "@/components/themed-logo";
import { block, getBlocks, getMedia, getSettings } from "@/lib/data";

export async function SiteFooter() {
  const [settings, blocks, sponsors] = await Promise.all([getSettings(), getBlocks(), getMedia("sponsor")]);
  const note = block(blocks, "footer", "More of the club", "More about the club will be added here soon.");
  return (
    <footer className="mt-20 max-md:pb-[4.5rem]">
      {sponsors.length > 0 ? (
        <section className="border-t border-foreground/15 bg-card" aria-label="Sponsors">
          <Frame className="py-8">
            <p className="text-center text-xs tracking-[0.3em] text-muted-foreground uppercase">Our sponsors</p>
            <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
              {sponsors.map((sponsor) => {
                // eslint-disable-next-line @next/next/no-img-element
                const logo = <img src={`/api/media/${sponsor.id}`} alt={sponsor.title || "Sponsor"} className="h-14 w-auto max-w-44 object-contain" loading="lazy" />;
                return (
                  <li key={sponsor.id}>
                    {sponsor.link ? (
                      <a href={sponsor.link} target="_blank" rel="noopener noreferrer nofollow" aria-label={sponsor.title || "Sponsor website"}>
                        {logo}
                      </a>
                    ) : (
                      logo
                    )}
                  </li>
                );
              })}
            </ul>
          </Frame>
        </section>
      ) : null}
      <div className="hero-surface">
      <Frame className="grid gap-8 py-10 md:grid-cols-[auto_1fr_auto] md:items-center">
        <ThemedLogo tone="light" className="h-28 w-auto" />
        <div>
          <p className="font-display text-xl tracking-[0.16em] uppercase">{settings.clubName}</p>
          <p className="mt-2 max-w-xl font-serif text-lg leading-relaxed text-[#f7f1e6]/85">{note.body}</p>
          <p className="mt-3 text-sm text-[#f7f1e6]/90">{settings.contactLine}</p>
          <nav className="mt-4 flex flex-wrap gap-x-5 text-sm" aria-label="Footer">
            <Link href="/register" className="inline-flex min-h-11 items-center underline decoration-[#f7f1e6]/30 underline-offset-4">Register</Link>
            <Link href="/players" className="inline-flex min-h-11 items-center underline decoration-[#f7f1e6]/30 underline-offset-4">Registered players</Link>
            <Link href="/rules" className="inline-flex min-h-11 items-center underline decoration-[#f7f1e6]/30 underline-offset-4">Rules and code of conduct</Link>
            <Link href="/squads" className="inline-flex min-h-11 items-center underline decoration-[#f7f1e6]/30 underline-offset-4">Group squads</Link>
            <Link href="/auction" className="inline-flex min-h-11 items-center underline decoration-[#f7f1e6]/30 underline-offset-4">Auction</Link>
            <Link href="/leaderboard" className="inline-flex min-h-11 items-center underline decoration-[#f7f1e6]/30 underline-offset-4">Leaderboard</Link>
            <Link href="/gallery" className="inline-flex min-h-11 items-center underline decoration-[#f7f1e6]/30 underline-offset-4">Gallery</Link>
            <Link href="/updates" className="inline-flex min-h-11 items-center underline decoration-[#f7f1e6]/30 underline-offset-4">Reels and updates</Link>
            <Link href="/sponsors" className="inline-flex min-h-11 items-center underline decoration-[#f7f1e6]/30 underline-offset-4">Sponsors</Link>
            <PushButton className="decoration-[#f7f1e6]/30" />
          </nav>
        </div>
        <Link href="/desk" className="inline-flex min-h-11 items-center text-sm tracking-wide text-[#f7f1e6]/90 underline decoration-[#f7f1e6]/30 underline-offset-4">
          Organiser login
        </Link>
      </Frame>
      </div>
    </footer>
  );
}
