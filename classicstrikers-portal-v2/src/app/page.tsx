import Image from "next/image";
import { ClipboardList, Gavel, ScrollText, ShieldCheck, Trophy, UserRound, Users } from "lucide-react";
import { Suspense } from "react";
import { ClubLink, Frame, Opening, SectionTitle } from "@/components/frame";
import { ThemedLogo } from "@/components/themed-logo";
import { Prose } from "@/components/prose";
import { Scoreboard } from "@/components/scoreboard";
import { csp } from "@/lib/content";
import { PlayerTile } from "@/components/player-card";
import { AuctionSpotlight } from "@/components/auction-spotlight";
import { block, countdownFor, getAuctionMarks, getBlocks, getBoard, getMatches, getNews, getRegistrationCount, getRoster, getSeries, getSettings, getTheme } from "@/lib/data";
import { Countdown } from "@/components/countdown";
import { SocialStrip } from "@/components/social-strip";
import { LiveBanner } from "@/components/live-score";
import { getLiveMatches } from "@/lib/live";

const stepIcons = [ClipboardList, Gavel, Trophy];

export default function HomePage() {
  return (
    <Suspense fallback={<Opening label="Classic Strikers" />}>
      <HomeBody />
    </Suspense>
  );
}

async function HomeBody() {
  const [settings, blocks, series, news, registered, roster, matches, marks, board, theme] = await Promise.all([

    getSettings(),
    getBlocks(),
    getSeries(),
    getNews(true),
    getRegistrationCount(),
    getRoster(),
    getMatches(),
    getAuctionMarks(),
    getBoard(),
    getTheme(),
  ]);
  const countdown = countdownFor(settings);
  const placedByGroup = Object.fromEntries(
    series.sides.map((side) => {
      const players = roster.filter((player) => player.teamId === side.id && player.status === "sold");
      return [side.id, { count: players.length, spent: players.reduce((sum, player) => sum + (player.auctionPrice ?? 0), 0) }];
    }),
  );
  const spotlighted = (player: { id: string }) => Number(player.id === marks.topId || player.id === marks.liveId);
  const squad = [...roster].sort((a, b) => spotlighted(b) - spotlighted(a) || Number(b.photoV != null) - Number(a.photoV != null)).slice(0, 8);
  const about = block(blocks, "about", "The club", "");
  const steps = block(blocks, "steps", "How it works", "");
  const kit = block(blocks, "kit", "One club, one jersey", "");
  const latest = news.slice(0, 3);
  const stepLines = steps.body
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const liveNow = (await getLiveMatches()).filter((match) => !match.finished).length;
  return (
    <>
      <LiveBanner count={liveNow} />
      <section className="hero-surface overflow-hidden">
        {theme.heroImageId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/media/${theme.heroImageId}`}
            alt=""
            className="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-full object-cover object-center opacity-55 [mask-image:linear-gradient(to_left,black_20%,transparent_85%)] md:w-3/5"
          />
        ) : (
        <Image
            src="/brand/jersey-front.jpg"
            alt=""
            width={900}
            height={1117}
            priority
            className="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-full object-cover object-top opacity-25 [mask-image:linear-gradient(to_left,black_10%,transparent_70%)] md:w-3/5"
          />
        )}
        <Frame className="grid items-center gap-10 py-12 md:grid-cols-[1.25fr_1fr] md:py-20">
          <div>
            <p className="text-xs tracking-[0.3em] text-(--hero-accent) uppercase">{settings.seasonName}</p>
            <h1 className="mt-3 font-display text-5xl leading-[0.95] tracking-[0.06em] uppercase sm:text-7xl">
              {settings.clubName}
            </h1>
            <p className="mt-5 max-w-xl font-serif text-2xl leading-snug text-[#f7f1e6]/90">{settings.tagline}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {settings.registrationOpen ? (
                <ClubLink href="/register" tone="light">
                  Register as a player
                </ClubLink>
              ) : (
                <ClubLink href="/auction" tone="light">
                  Follow the auction
                </ClubLink>
              )}
              <ClubLink href="/rules" tone="outlineLight">
                Rules and code of conduct
              </ClubLink>
            </div>
            {countdown ? (
              <div className="mt-8">
                <Countdown target={countdown.target} label={countdown.label} />
              </div>
            ) : null}
            <dl className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-[#f7f1e6]/20 pt-6">
              <div>
                <dt className="text-xs tracking-[0.18em] text-(--hero-accent) uppercase">Auction base price</dt>
                <dd className="mt-1 font-display text-4xl sm:text-5xl">{csp(settings.basePrice)}</dd>
              </div>
              <div>
                <dt className="text-xs tracking-[0.18em] text-(--hero-accent) uppercase">Groups</dt>
                <dd className="mt-1 font-display text-4xl sm:text-5xl">2</dd>
              </div>
              <div>
                <dt className="text-xs tracking-[0.18em] text-(--hero-accent) uppercase">{registered > 0 ? "Registered" : "Registration"}</dt>
                <dd className="mt-1 font-display text-4xl tabular-nums sm:text-5xl">
                  {registered > 0 ? registered : settings.registrationOpen ? "Open" : "Closed"}
                </dd>
              </div>
            </dl>
          </div>
          <div className="flex justify-center md:justify-end">
            <ThemedLogo tone="light" priority className="h-72 w-auto drop-shadow-[0_12px_40px_rgba(0,0,0,0.45)] sm:h-96" />
          </div>
        </Frame>
      </section>

      <Frame className="grid gap-20 pt-16">
        <section>
          <SectionTitle eyebrow="From sign-up to the title" title={steps.title} />
          <ol className="relative mt-8 grid gap-4 md:grid-cols-3">
            <div className="absolute top-[3.25rem] right-[16%] left-[16%] hidden h-0.5 bg-primary/30 md:block" aria-hidden="true" />
            {stepLines.map((line, index) => {
              const Icon = stepIcons[index % stepIcons.length];
              return (
                <li key={index} className="relative border border-foreground/20 bg-card p-6">
                  <div className="relative flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary font-display text-xl text-primary-foreground">{index + 1}</span>
                    <Icon className="size-7 text-primary" aria-hidden="true" />
                  </div>
                  <p className="mt-4 font-serif text-xl leading-snug">{line}</p>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <SectionTitle eyebrow="Two groups" title={about.title} />
            <Prose text={about.body} className="mt-6 space-y-4 font-serif text-xl leading-relaxed" />
            <div className="mt-6 flex items-center gap-3 border-l-4 border-primary bg-card px-4 py-3">
              <Users className="size-6 shrink-0 text-primary" aria-hidden="true" />
              <p className="font-serif text-lg">
                Every player&apos;s auction starts at <strong>{csp(settings.basePrice)}</strong>.
              </p>
            </div>
          </div>
          <Scoreboard series={series} season={settings.seasonName} matches={matches} placed={placedByGroup} />
        </section>
      </Frame>

      {settings.rosterPublic ? <AuctionSpotlight roster={roster} marks={marks} auctionName={board.auction?.name ?? ""} /> : null}

      <section className="mt-20">
        <Frame>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle eyebrow={registered > 0 ? `${registered} registered so far` : "Be the first"} title="Meet the players" />
            <ClubLink href="/players" tone="ghost">
              See all players
            </ClubLink>
          </div>
          {settings.rosterPublic && squad.length > 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              {squad.map((player) => (
                <PlayerTile
                  key={player.id}
                  player={player}
                  showStats={false}
                  marks={marks}
                  group={player.status === "sold" ? series.sides.find((side) => side.id === player.teamId)?.name : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="mt-8">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4" aria-hidden="true">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="border-2 border-dashed border-foreground/25 bg-card/50">
                    <div className="grid aspect-[4/5] place-items-center text-muted-foreground/60">
                      <div className="grid justify-items-center gap-2 text-center text-xs tracking-[0.14em] uppercase">
                        <UserRound className="size-14" />
                        Your photo here
                      </div>
                    </div>
                    <div className="border-t-2 border-dashed border-foreground/25 p-3">
                      <div className="h-4 w-3/4 bg-muted" />
                      <div className="mt-2 h-3 w-1/2 bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-5 font-serif text-xl">
                {settings.registrationOpen ? "Players appear here as they register. Be the first." : "The player list will appear here."}
              </p>
              {settings.registrationOpen ? (
                <div className="mt-4">
                  <ClubLink href="/register">Register as a player</ClubLink>
                </div>
              ) : null}
            </div>
          )}
        </Frame>
      </section>

      <section className="mt-20 bg-[#1c1412] text-[#f7f1e6]">
        <Frame className="grid items-center gap-10 py-14 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="text-xs tracking-[0.26em] text-(--hero-accent) uppercase">The club jersey</p>
            <h2 className="mt-2 font-serif text-4xl">{kit.title}</h2>
            <p className="mt-4 font-serif text-xl leading-relaxed text-[#f7f1e6]/85">{kit.body}</p>
            <p className="mt-5 flex items-center gap-2 text-sm text-[#f7f1e6]/70">
              <ShieldCheck className="size-5 text-(--hero-accent)" aria-hidden="true" />
              Group A and Group B wear the same jersey.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <figure>
              <Image
                src="/brand/jersey-front.jpg"
                alt="Front of the Classic Strikers jersey, maroon and black with white piping and the club crest on the chest"
                width={900}
                height={1117}
                className="aspect-[4/5] w-full object-cover"
              />
              <figcaption className="mt-2 text-xs tracking-[0.18em] text-[#f7f1e6]/70 uppercase">Front</figcaption>
            </figure>
            <figure>
              <Image
                src="/brand/jersey-back.jpg"
                alt="Back of the Classic Strikers jersey with the player name and number in white"
                width={900}
                height={1198}
                className="aspect-[4/5] w-full object-cover"
              />
              <figcaption className="mt-2 text-xs tracking-[0.18em] text-[#f7f1e6]/70 uppercase">Back, name and number</figcaption>
            </figure>
          </div>
        </Frame>
      </section>

      <Suspense fallback={null}>
        <SocialStrip />
      </Suspense>

      <Frame className="grid gap-20 pt-16">
        <section>
          <SectionTitle eyebrow="Before you play" title="Rules and code of conduct" />
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Link2 href="/rules#match-rules" title="Match rules" text="Standard tennis-ball cricket rules for every match of the tournament." />
            <Link2 href="/rules#conduct" title="Code of conduct" text="How every Classic Strikers player behaves on the field and off it." />
          </div>
        </section>

        <section>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle eyebrow="Club notes" title="From the club" />
            <ClubLink href="/news" tone="ghost">
              All the news
            </ClubLink>
          </div>
          {latest.length === 0 ? (
            <p className="mt-6 font-serif text-lg">No notes yet. The organisers will post them here.</p>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {latest.map((item) => (
                <article key={item.id} className="border border-foreground/15 bg-card p-6">
                  <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">{item.createdOn}</p>
                  <h3 className="mt-1 font-serif text-2xl">{item.title}</h3>
                  <Prose text={item.body} className="mt-3 space-y-3 font-serif text-lg leading-relaxed" />
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="hero-surface px-6 py-12 text-center sm:px-12">
          <h2 className="font-serif text-4xl">
            {settings.registrationOpen ? "Your name goes on the list first." : "Registration is closed."}
          </h2>
          <p className="mx-auto mt-3 max-w-xl font-serif text-xl text-[#f7f1e6]/85">
            {settings.registrationOpen
              ? `Fill in the player form once. The auction starts every player at ${csp(settings.basePrice)}.`
              : "Follow the auction and the tournament from this site."}
          </p>
          <div className="mt-6 flex justify-center">
            <ClubLink href={settings.registrationOpen ? "/register" : "/auction"} tone="light">
              {settings.registrationOpen ? "Open the player form" : "See the auction"}
            </ClubLink>
          </div>
        </section>
      </Frame>
    </>
  );
}

function Link2({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <a href={href} className="group flex items-start gap-4 border border-foreground/15 bg-card p-6 transition-colors hover:border-primary">
      <ScrollText className="mt-1 size-8 shrink-0 text-primary" aria-hidden="true" />
      <span>
        <span className="block font-serif text-2xl group-hover:text-primary">{title}</span>
        <span className="mt-1 block text-muted-foreground">{text}</span>
      </span>
    </a>
  );
}
