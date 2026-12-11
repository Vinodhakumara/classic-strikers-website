import { ImageResponse } from "next/og";
import { isDesk } from "@/lib/auth";
import { csp } from "@/lib/content";
import { sql } from "@/lib/db";
import { getSeries, getSettings } from "@/lib/data";
import { liveTournamentId } from "@/lib/tournaments";
import { CARD, Footer, Frame, cardHeaders, paletteFor, pictureData } from "@/lib/cards";

export async function GET(_request: Request, context: { params: Promise<{ team: string }> }) {
  const { team } = await context.params;
  const teamId = Number(team);
  if (teamId !== 1 && teamId !== 2) return new Response(null, { status: 404 });
  const tournamentId = await liveTournamentId();
  const [series, settings, palette, players] = await Promise.all([
    getSeries(tournamentId),
    getSettings(tournamentId),
    paletteFor(tournamentId),
    sql<{ full_name: string; role: string; auction_price: number | null }>(
      `select full_name, role, auction_price from registrations where tournament_id = $1 and team_id = $2 and status = 'sold' order by auction_price desc nulls last, full_name limit 16`,
      [tournamentId, teamId],
    ),
  ]);
  if (!settings.rosterPublic && !(await isDesk())) return new Response(null, { status: 404 });
  const side = series.sides[teamId - 1];
  const logo = await pictureData(side.logoId, 260);
  const columns = players.length > 8 ? 2 : 1;
  const size = players.length > 12 ? 30 : players.length > 8 ? 34 : 42;
  return new ImageResponse(
    (
      <Frame palette={palette}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" width={150} height={150} style={{ objectFit: "contain" }} />
          ) : null}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 30, letterSpacing: 8, textTransform: "uppercase", color: palette.accent }}>Our squad</div>
            <div style={{ display: "flex", fontSize: 72, fontWeight: 900 }}>{side.name}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", width: "100%", marginTop: 44, gap: 0 }}>
          {players.length === 0 ? <div style={{ display: "flex", fontSize: 40 }}>No players yet.</div> : null}
          {players.map((player, index) => (
            <div key={index} style={{ display: "flex", width: columns === 2 ? "50%" : "100%", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderBottom: "1px solid #f7f1e633", fontSize: size }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ display: "flex", fontWeight: 700 }}>{player.full_name}</span>
                <span style={{ display: "flex", fontSize: Math.round(size * 0.6), color: palette.accent }}>{player.role}</span>
              </div>
              <span style={{ display: "flex", color: palette.accent, fontWeight: 800 }}>{csp(Number(player.auction_price ?? 0))}</span>
            </div>
          ))}
        </div>
        <Footer palette={palette} left={settings.clubName} right={settings.seasonName} />
      </Frame>
    ),
    { ...CARD, headers: cardHeaders },
  );
}
