import Link from "next/link";
import { Suspense } from "react";
import { Frame } from "@/components/frame";
import { Logo } from "@/components/logo";
import { ThemedLogo } from "@/components/themed-logo";
import { NavLinks, NavStatic, type NavGroup, type NavItem } from "@/components/nav-links";
import { getNavPages, getSettings, type Settings } from "@/lib/data";
import { csp } from "@/lib/content";

function flatItems(pages: { slug: string; title: string }[]): NavItem[] {
  return [
    { href: "/", label: "Home" },
    { href: "/register", label: "Register" },
    { href: "/players", label: "Players" },
    { href: "/auction", label: "Auction" },
    { href: "/tournament", label: "Tournament" },
    { href: "/rules", label: "Rules" },
    { href: "/polls", label: "Fan polls" },
    { href: "/news", label: "News" },
    ...pages.map((page) => ({ href: `/club/${page.slug}`, label: page.title })),
  ];
}

function groupsFor(pages: { slug: string; title: string }[]): NavGroup[] {
  return [
    { label: "Home", href: "/" },
    {
      label: "Players",
      items: [
        { href: "/players", label: "Registered players" },
        { href: "/squads", label: "Group squads" },
        { href: "/auction", label: "Auction" },
      ],
    },
    {
      label: "Tournament",
      items: [
        { href: "/live", label: "Live scores" },
        { href: "/tournament", label: "Fixtures and results" },
        { href: "/leaderboard", label: "Leaderboard" },
        { href: "/recap", label: "Season recap" },
        { href: "/polls", label: "Fan polls" },
        { href: "/rules", label: "Rules and conduct" },
      ],
    },
    {
      label: "Club",
      items: [
        { href: "/news", label: "News" },
        { href: "/gallery", label: "Gallery" },
        { href: "/updates", label: "Reels and updates" },
        { href: "/sponsors", label: "Sponsors" },
        ...pages.map((page) => ({ href: `/club/${page.slug}`, label: page.title })),
      ],
    },
  ];
}

function gateLabel(settings: Settings): string {
  if (settings.registrationOpen) return `Registration open · Base price ${csp(settings.basePrice)}`;
  if (settings.auctionOpen) return "Auction in progress";
  return "Tournament";
}

export async function SiteHeader() {
  const [settings, pages] = await Promise.all([getSettings(), getNavPages()]);
  const items = flatItems(pages);
  return (
    <header>
      <div className="bg-primary text-primary-foreground">
        <Frame className="flex items-center justify-between gap-3 py-2 text-xs tracking-[0.18em] uppercase">
          <span>{settings.seasonName}</span>
          <span className="text-right">{gateLabel(settings)}</span>
        </Frame>
      </div>
      <div className="border-b border-foreground/15 bg-card/60">
        <Frame className="flex flex-wrap items-center justify-between gap-3 py-3">
          <Link href="/" className="flex items-center gap-3" aria-label={`${settings.clubName} home`}>
            <ThemedLogo className="h-12 w-auto sm:h-16" priority />
            <span className="font-display text-base leading-none tracking-[0.12em] uppercase sm:text-2xl sm:tracking-[0.14em]">
              {settings.clubName}
            </span>
          </Link>
          <Suspense fallback={<NavStatic items={items} />}>
            <NavLinks groups={groupsFor(pages)} registerOpen={settings.registrationOpen} />
          </Suspense>
        </Frame>
      </div>
    </header>
  );
}

export function HeaderFallback() {
  const items = flatItems([]);
  return (
    <header>
      <div className="bg-primary text-primary-foreground">
        <Frame className="py-2 text-xs tracking-[0.18em] uppercase">Classic Strikers</Frame>
      </div>
      <div className="border-b border-foreground/15 bg-card/60">
        <Frame className="flex flex-col gap-3 py-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Logo className="h-16 w-auto" />
            <span className="font-display text-xl tracking-[0.14em] uppercase sm:text-2xl">Classic Strikers</span>
          </div>
          <NavStatic items={items} />
        </Frame>
      </div>
    </header>
  );
}
