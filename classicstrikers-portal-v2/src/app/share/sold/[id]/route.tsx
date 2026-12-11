import { ImageResponse } from "next/og";
import { isDesk } from "@/lib/auth";
import { csp, idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { getSeries, getSettings } from "@/lib/data";
import { CARD, Footer, Frame, cardHeaders, paletteFor, pictureData, playerPhotoData } from "@/lib/cards";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!idOk(id)) return new Response(null, { status: 404 });
  const rows = await sql<{ full_name: string; role: string; team_id: number | null; auction_price: number | null; tournament_id: string }>(
    `select full_name, role, team_id, auction_price, tournament_id from registrations where id = $1 and status = 'sold'`,
    [id],
  );
  const player = rows[0];
  if (!player || player.team_id == null || player.auction_price == null) return new Response(null, { status: 404 });
  const [series, settings, palette, photo] = await Promise.all([
    getSeries(player.tournament_id),
    getSettings(player.tournament_id),
    paletteFor(player.tournament_id),
    playerPhotoData(request, id),
  ]);
  if (!settings.rosterPublic && !(await isDesk())) return new Response(null, { status: 404 });
  const side = series.sides.find((item) => item.id === Number(player.team_id)) ?? series.sides[0];
  const logo = await pictureData(side.logoId, 200);
  return new ImageResponse(
    (
      <Frame palette={palette}>
        <div style={{ display: "flex", fontSize: 150, fontWeight: 900, letterSpacing: 18, color: palette.accent }}>SOLD</div>
        <div style={{ display: "flex", marginTop: 24, width: 520, height: 650, border: `8px solid ${palette.accent}`, background: "#00000055", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" width={520} height={650} style={{ objectFit: "cover" }} />
          ) : (
            <div style={{ display: "flex", fontSize: 220, color: palette.accent }}>{player.full_name.slice(0, 1)}</div>
          )}
        </div>
        <div style={{ display: "flex", marginTop: 36, fontSize: 76, fontWeight: 800, textAlign: "center" }}>{player.full_name}</div>
        <div style={{ display: "flex", marginTop: 8, fontSize: 34, letterSpacing: 6, textTransform: "uppercase", color: palette.accent }}>{player.role}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 30 }}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" width={96} height={96} style={{ objectFit: "contain" }} />
          ) : null}
          <div style={{ display: "flex", fontSize: 44 }}>to {side.name}</div>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 900, color: palette.accent }}>{csp(Number(player.auction_price))}</div>
        </div>
        <Footer palette={palette} left={settings.clubName} right={settings.seasonName} />
      </Frame>
    ),
    { ...CARD, headers: cardHeaders },
  );
}
