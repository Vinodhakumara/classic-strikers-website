import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { headers } from "next/headers";
import { getNavPages, getRoster, getSettings } from "@/lib/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost";
  const proto = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("127.") || host.startsWith("localhost") ? "http" : "https");
  const base = `${proto}://${host}`;
  const [settings, pages] = await Promise.all([getSettings(), getNavPages()]);
  const roster = settings.rosterPublic ? await getRoster() : [];
  const paths = [
    "/",
    "/register",
    "/players",
    "/squads",
    "/auction",
    "/tournament",
    "/leaderboard",
    "/rules",
    "/gallery",
    "/updates",
    "/news",
    "/polls",
    "/recap",
    "/sponsors",
    "/live",
    ...pages.map((page) => `/club/${page.slug}`),
    ...roster.map((player) => `/players/${player.id}`),
  ];
  return paths.map((path) => ({ url: `${base}${path}` }));
}
