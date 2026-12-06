import "server-only";

import { randomUUID } from "node:crypto";
import { logAction } from "@/lib/audit";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { photoFile, processMedia } from "@/lib/photo";
import { contrastOk, hexOk, THEMES, themeById } from "@/lib/themes";
import { managedTournamentId, saveTournamentSetting } from "@/lib/tournaments";

function back(request: Request, notice: string) {
  return redirectTo(request, `/desk?tab=theme&notice=${notice}`);
}

const PICTURES: Record<string, string> = {
  hero: "Changed the home banner picture",
  logo: "Changed the tournament logo",
  team1: "Changed the logo of group 1",
  team2: "Changed the logo of group 2",
};
const UPLOADS = new Set(Object.keys(PICTURES));

export async function themeAction(request: Request, form: FormData) {
  const intent = field(form, "intent");
  const tid = await managedTournamentId();

  if (intent === "save") {
    const id = field(form, "theme");
    if (!THEMES.some((theme) => theme.id === id)) return back(request, "invalid");
    const custom = form.get("use_custom") === "on" ? field(form, "primary") : "";
    if (custom !== "" && !hexOk(custom)) return back(request, "invalid");
    if (custom !== "" && !contrastOk(custom)) return back(request, "theme_contrast");
    const typed = field(form, "tagline");
    if (typed.length > 140) return back(request, "invalid");
    const tagline = form.get("suggested_tagline") === "on" ? themeById(id).tagline : typed;
    await saveTournamentSetting(tid, "theme", id);
    await saveTournamentSetting(tid, "theme_primary", custom);
    await saveTournamentSetting(tid, "tagline", tagline);
    const assets = themeById(id).assets;
    const useAssets = assets != null && form.get("use_assets") === "on";
    await saveTournamentSetting(tid, "theme_assets", useAssets ? "true" : "false");
    if (assets && useAssets) {
      await sql(`update teams set name = $1, short_name = $2 where tournament_id = $3 and id = 1`, [assets.names[0], assets.shorts[0], tid]);
      await sql(`update teams set name = $1, short_name = $2 where tournament_id = $3 and id = 2`, [assets.names[1], assets.shorts[1], tid]);
    }
    await logAction("Changed the tournament theme", themeById(id).name);
    return back(request, "theme_saved");
  }

  if (UPLOADS.has(intent)) {
    const file = photoFile(form);
    const processed = file ? await processMedia(file, intent.startsWith("team") ? "team" : (intent as "hero" | "logo")) : null;
    if (!file) return back(request, "theme_nofile");
    if (!processed) return back(request, "photo");
    const id = randomUUID();
    await sql(`insert into media (id, kind, title, link, mime, data, sort, tournament_id) values ($1, $2, '', '', $3, $4, 0, $5)`, [id, intent, processed.mime, processed.data, tid]);
    await sql(`delete from media where tournament_id = $1 and kind = $2 and id <> $3`, [tid, intent, id]);
    await logAction(PICTURES[intent]);
    return back(request, "theme_saved");
  }

  if (intent.startsWith("remove_") && UPLOADS.has(intent.slice(7))) {
    await sql(`delete from media where tournament_id = $1 and kind = $2`, [tid, intent.slice(7)]);
    await logAction("Removed a picture", intent.slice(7));
    return back(request, "theme_removed");
  }

  return back(request, "invalid");
}
