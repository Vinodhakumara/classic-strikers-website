import { Suspense } from "react";
import { readQuery } from "@/components/desk/players-tab";
import { DeskView } from "@/components/desk/view";
import { Login } from "@/components/desk/login";
import { Opening } from "@/components/frame";
import { deskRole, deskSecret } from "@/lib/auth";
import { ScorerView } from "@/components/desk/scorer-view";
import {
  getAdminPlayers,
  getAllMatchStats,
  getAllPages,
  getBids,
  getBlocks,
  getAuctions,
  getAuctionGroups,
  getTheme,
  getCspPeople,
  getBoard,
  getHistory,
  getMedia,
  getMatches,
  getNews,
  getRegistrationCount,
  getSeries,
  getSettings,
  getTournaments,
} from "@/lib/data";
import { managedTournamentId } from "@/lib/tournaments";
import { getDeskLive } from "@/lib/live";
import { getPolls } from "@/lib/polls";
import { subscriberCount } from "@/lib/push";
import { getCheckIn, getViews } from "@/lib/extras";
import { getInstagramHandle, getSocialPosts } from "@/lib/social";

export const metadata = {
  title: "Club desk",
  robots: { index: false, follow: false },
};

export default function DeskPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<Opening label="Club desk" />}>
      <DeskBody searchParams={searchParams} />
    </Suspense>
  );
}

async function DeskBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : undefined;
  const tab = typeof params.tab === "string" ? params.tab : "season";
  const role = await deskRole();
  if (!role) {
    return <Login configured={deskSecret() !== ""} notice={notice} />;
  }
  const tid = await managedTournamentId();
  if (role === "scorer") {
    const [series, liveMatches] = await Promise.all([getSeries(tid), getDeskLive(tid)]);
    return <ScorerView notice={notice} series={series} matches={liveMatches} />;
  }
  const [settings, blocks, series, news, matches, players, pages, registered, history, stats, gallery, sponsors, board, bids, auctions, tournaments, groups, people, theme, social, handle, liveMatches, polls, checkIn, subscribers, views] = await Promise.all([
    getSettings(tid),
    getBlocks(tid),
    getSeries(tid),
    getNews(false, tid),
    getMatches(tid),
    getAdminPlayers(tid),
    getAllPages(),
    getRegistrationCount(tid),
    tab === "history" ? getHistory() : Promise.resolve([]),
    tab === "matches" ? getAllMatchStats(tid) : Promise.resolve([]),
    tab === "media" ? getMedia("gallery", true, tid) : Promise.resolve([]),
    tab === "media" ? getMedia("sponsor", true, tid) : Promise.resolve([]),
    getBoard(tid),
    tab === "auction" ? getBids(60, tid) : Promise.resolve([]),
    tab === "auction" ? getAuctions(tid) : Promise.resolve([]),
    getTournaments(),
    tab === "auction" || tab === "players" ? getAuctionGroups(tid) : Promise.resolve([]),
    tab === "points" ? getCspPeople() : Promise.resolve([]),
    tab === "theme" ? getTheme(tid) : Promise.resolve(null),
    tab === "social" ? getSocialPosts(60, true) : Promise.resolve([]),
    tab === "social" ? getInstagramHandle() : Promise.resolve(""),
    tab === "live" ? getDeskLive(tid) : Promise.resolve([]),
    tab === "polls" ? getPolls(tid) : Promise.resolve([]),
    tab === "checkin" ? getCheckIn(tid) : Promise.resolve([]),
    tab === "alerts" ? subscriberCount() : Promise.resolve(0),
    tab === "visitors" ? getViews() : Promise.resolve({ days: [], pages: [], total: 0 }),
  ]);
  return (
    <DeskView
      tab={tab}
      notice={notice}
      settings={settings}
      blocks={blocks}
      series={series}
      news={news}
      matches={matches}
      players={players}
      pages={pages}
      registered={registered}
      query={readQuery(params)}
      history={history}
      stats={stats}
      gallery={gallery}
      sponsors={sponsors}
      board={board}
      bids={bids}
      auctions={auctions}
      tournaments={tournaments}
      groups={groups}
      theme={theme}
      people={people}
      social={social}
      handle={handle}
      liveMatches={liveMatches}
      polls={polls}
      checkIn={checkIn}
      views={views}
      subscribers={subscribers}
      managedId={tid}
    />
  );
}
