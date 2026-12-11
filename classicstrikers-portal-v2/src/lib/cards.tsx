import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { sql } from "@/lib/db";
import { getTheme } from "@/lib/data";
import { themeById } from "@/lib/themes";

export const CARD = { width: 1080, height: 1350 };

export type Palette = { a: string; b: string; c: string; accent: string };

const DEFAULT_PALETTE: Palette = { a: "#3a0d10", b: "#5a1418", c: "#1c0607", accent: "#f0c46b" };

export async function paletteFor(tournamentId: string): Promise<Palette> {
  const theme = await getTheme(tournamentId);
  const hero = themeById(theme.id).hero;
  return hero ? { a: hero.a, b: hero.b, c: hero.c, accent: hero.accent } : DEFAULT_PALETTE;
}

export async function pictureData(source: string | null, size = 700): Promise<string | null> {
  if (!source) return null;
  try {
    let input: Buffer;
    if (source.startsWith("/")) {
      input = await readFile(path.join(process.cwd(), "public", source));
    } else {
      const rows = await sql<{ data: Uint8Array }>(`select data from media where id = $1`, [source]);
      if (!rows[0]) return null;
      input = Buffer.from(rows[0].data);
    }
    const png = await sharp(input).resize(size, size, { fit: "inside", withoutEnlargement: true }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function playerPhotoData(request: Request, id: string): Promise<string | null> {
  try {
    const { GET } = await import("@/app/api/photo/[id]/route");
    const response = await GET(request, { params: Promise.resolve({ id }) });
    if (!response.ok) return null;
    const png = await sharp(Buffer.from(await response.arrayBuffer())).resize(640, 800, { fit: "cover", position: "attention" }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

export function Frame({ palette, children }: { palette: Palette; children: React.ReactNode }) {
  return (
    <div
      style={{
        width: CARD.width,
        height: CARD.height,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: 64,
        color: "#f7f1e6",
        backgroundImage: `linear-gradient(160deg, ${palette.a} 0%, ${palette.b} 55%, ${palette.c} 100%)`,
        fontFamily: "sans-serif",
      }}
    >
      {children}
    </div>
  );
}

export function Footer({ palette, left, right }: { palette: Palette; left: string; right: string }) {
  return (
    <div style={{ display: "flex", width: "100%", justifyContent: "space-between", marginTop: "auto", borderTop: `3px solid ${palette.accent}`, paddingTop: 24, fontSize: 30, letterSpacing: 3, textTransform: "uppercase" }}>
      <span style={{ display: "flex" }}>{left}</span>
      <span style={{ display: "flex", color: palette.accent }}>{right}</span>
    </div>
  );
}

export const cardHeaders = { "cache-control": "public, max-age=300" };
