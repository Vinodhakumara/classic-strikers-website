import { Suspense } from "react";
import { readQuery } from "@/components/desk/players-tab";
import { DeskView } from "@/components/desk/view";
import { Login } from "@/components/desk/login";
import { Opening } from "@/components/frame";
import { deskSecret, isDesk } from "@/lib/auth";
import {
  getAdminPlayers,
  getAllMatchStats,
  getAllPages,
  getBids,
  getBlocks,
  getBoard,
  getHistory,
  getMedia,
  getMatches,
  getNews,
  getRegistrationCount,
  getSeries,
  getSettings,
} from "@/lib/data";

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
  if (!(await isDesk())) {
    return <Login configured={deskSecret() !== ""} notice={notice} />;
  }
  const [settings, blocks, series, news, matches, players, pages, registered, history, stats, gallery, sponsors, board, bids] = await Promise.all([
    getSettings(),
    getBlocks(),
    getSeries(),
    getNews(false),
    getMatches(),
    getAdminPlayers(),
    getAllPages(),
    getRegistrationCount(),
    tab === "history" ? getHistory() : Promise.resolve([]),
    tab === "matches" ? getAllMatchStats() : Promise.resolve([]),
    tab === "media" ? getMedia("gallery", true) : Promise.resolve([]),
    tab === "media" ? getMedia("sponsor", true) : Promise.resolve([]),
    getBoard(),
    tab === "auction" ? getBids() : Promise.resolve([]),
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
    />
  );
}
