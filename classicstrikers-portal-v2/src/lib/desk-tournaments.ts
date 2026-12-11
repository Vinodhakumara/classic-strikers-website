import "server-only";

import { cookieOptions } from "@/lib/auth";
import { logAction } from "@/lib/audit";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { createTournament, liveTournamentId, MANAGE_COOKIE, setLiveTournament, TOURNAMENT_LIMIT } from "@/lib/tournaments";

function back(request: Request, notice: string, tab = "tournaments") {
  return redirectTo(request, `/desk?tab=${tab}&notice=${notice}`);
}

function managing(response: ReturnType<typeof redirectTo>, id: string) {
  response.cookies.set(MANAGE_COOKIE, id, cookieOptions());
  return response;
}

export async function tournamentAction(request: Request, form: FormData) {
  const intent = field(form, "intent");
  const name = field(form, "name");

  if (intent === "create") {
    const count = await sql<{ n: number | string }>(`select count(*)::int as n from tournaments`);
    if (Number(count[0]?.n ?? 0) >= TOURNAMENT_LIMIT) return back(request, "tournament_full");
    if (name.length < 2 || name.length > 60) return back(request, "tournament_name");
    const source = field(form, "copy_from");
    const copyFrom = idOk(source) ? source : null;
    const id = await createTournament(name, copyFrom);
    if (form.get("go_live") === "on") await setLiveTournament(id);
    await logAction("Created a tournament", name);
    return managing(back(request, form.get("go_live") === "on" ? "tournament_live" : "tournament_created", "season"), id);
  }

  const id = field(form, "tournament_id");
  const rows = idOk(id) ? await sql<{ name: string }>(`select name from tournaments where id = $1`, [id]) : [];
  const found = rows[0];
  if (!found) return back(request, "invalid");

  if (intent === "manage") {
    const tab = field(form, "tab");
    return managing(back(request, "managing", /^[a-z]{3,12}$/.test(tab) ? tab : "season"), id);
  }
  if (intent === "live") {
    await setLiveTournament(id);
    await logAction("Tournament went live", found.name);
    return back(request, "tournament_live");
  }
  if (intent === "rename") {
    if (name.length < 2 || name.length > 60) return back(request, "tournament_name");
    await sql(`update tournaments set name = $2 where id = $1`, [id, name]);
    await logAction("Renamed a tournament", `${found.name} to ${name}`);
    return back(request, "saved");
  }
  if (intent === "remove") {
    const used = await sql<{ n: number | string }>(
      `select (select count(*) from registrations where tournament_id = $1)::int
            + (select count(*) from matches where tournament_id = $1)::int as n`,
      [id],
    );
    if ((await liveTournamentId()) === id || Number(used[0]?.n ?? 0) > 0) return back(request, "tournament_busy");
    await sql(`delete from tournaments where id = $1`, [id]);
    await logAction("Removed a tournament", found.name);
    const response = back(request, "tournament_removed");
    response.cookies.set(MANAGE_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
    return response;
  }
  return back(request, "invalid");
}
