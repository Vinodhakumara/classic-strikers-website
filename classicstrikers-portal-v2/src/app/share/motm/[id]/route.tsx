import { ImageResponse } from "next/og";
import { isDesk } from "@/lib/auth";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { getSeries, getSettings } from "@/lib/data";
import { CARD, Footer, Frame, cardHeaders, paletteFor, playerPhotoData } from "@/lib/cards";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!idOk(id)) return new Response(null, { status: 404 });
  const rows = await sql<{ label: string; tournament_id: string; team1_score: string; team2_score: string; motm_id: string; full_name: string; role: string; played_on: string | Date | null }>(
    `select m.label, m.tournament_id, m.team1_score, m.team2_score, m.motm_id, r.full_name, r.role, m.played_on
     from matches m join registrations r on r.id = m.motm_id where m.id = $1 and m.status = 'completed'`,
    [id],
  );
  const match = rows[0];
  if (!match) return new Response(null, { status: 404 });
  const [series, settings, palette, photo] = await Promise.all([
    getSeries(match.tournament_id),
    getSettings(match.tournament_id),
    paletteFor(match.tournament_id),
    playerPhotoData(request, match.motm_id),
  ]);
  if (!settings.rosterPublic && !(await isDesk())) return new Response(null, { status: 404 });
  const [first, second] = series.sides;
  return new ImageResponse(
    (
      <Frame palette={palette}>
        <div style={{ display: "flex", fontSize: 54, fontWeight: 800, letterSpacing: 10, color: palette.accent, textTransform: "uppercase" }}>Man of the match</div>
        <div style={{ display: "flex", marginTop: 28, width: 520, height: 650, border: `8px solid ${palette.accent}`, background: "#00000055", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" width={520} height={650} style={{ objectFit: "cover" }} />
          ) : (
            <div style={{ display: "flex", fontSize: 220, color: palette.accent }}>{match.full_name.slice(0, 1)}</div>
          )}
        </div>
        <div style={{ display: "flex", marginTop: 34, fontSize: 78, fontWeight: 800, textAlign: "center" }}>{match.full_name}</div>
        <div style={{ display: "flex", marginTop: 8, fontSize: 32, letterSpacing: 6, textTransform: "uppercase", color: palette.accent }}>{match.role}</div>
        <div style={{ display: "flex", marginTop: 30, fontSize: 40, textAlign: "center" }}>{match.label}</div>
        {match.team1_score || match.team2_score ? (
          <div style={{ display: "flex", marginTop: 12, fontSize: 36, color: "#f7f1e6cc" }}>
            {first.name} {match.team1_score || "-"} · {second.name} {match.team2_score || "-"}
          </div>
        ) : null}
        <Footer palette={palette} left={settings.clubName} right={settings.seasonName} />
      </Frame>
    ),
    { ...CARD, headers: cardHeaders },
  );
}
