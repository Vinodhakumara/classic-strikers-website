import { isDesk } from "@/lib/auth";
import { getAdminPlayers, getAuctionGroups, getSeries } from "@/lib/data";
import { logAction } from "@/lib/audit";
import { managedTournamentId } from "@/lib/tournaments";

function cell(value: unknown): string {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  if (!(await isDesk())) return new Response("Sign in to the club desk first.", { status: 403 });
  const tid = await managedTournamentId();
  const [players, series, groups] = await Promise.all([getAdminPlayers(tid), getSeries(tid), getAuctionGroups(tid)]);
  const pool = new Map(groups.map((item) => [item.id, item.name]));
  const group = new Map(series.sides.map((side) => [side.id, side.name]));
  const header = [
    "Name", "Mobile", "Email", "Role", "Batting", "Batting order", "Bowling", "Area", "Status", "Team", "Auction group", "Price (CSP)",
    "Matches", "Runs", "High score", "Average", "Strike rate", "Wickets", "Economy", "Best bowling",
    "CricHeroes profile", "Contact checked", "Registered on", "Notes",
  ];
  const rows = players.map((p) => [
    p.fullName, p.phone, p.email, p.role, p.batting, p.battingOrder, p.bowling, p.area, p.status,
    p.teamId != null ? group.get(p.teamId) ?? "" : "", p.groupId ? pool.get(p.groupId) ?? "" : "", p.auctionPrice ?? "",
    p.stats.matches ?? "", p.stats.runs ?? "", p.stats.highScore, p.stats.battingAvg ?? "", p.stats.strikeRate ?? "",
    p.stats.wickets ?? "", p.stats.economy ?? "", p.stats.bestBowling, p.stats.profile,
    p.contactChecked ? "Yes" : "No", p.createdOn, p.notes,
  ]);
  const csv = "\uFEFF" + [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
  await logAction("Exported players CSV", `${players.length} players`);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="classic-strikers-players.csv"',
      "cache-control": "no-store",
    },
  });
}
