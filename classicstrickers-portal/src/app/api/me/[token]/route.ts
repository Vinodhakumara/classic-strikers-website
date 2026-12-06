import { isUniqueViolation } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, forbidden, originOk, redirectTo } from "@/lib/http";
import { storePhoto } from "@/lib/photo";
import { getSettings } from "@/lib/data";
import { allow, clientKey } from "@/lib/rate";
import { checkEntry, tokenOk, updatePlayer } from "@/lib/registration";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!originOk(request)) return forbidden();
  const home = `/me/${token}`;
  if (!tokenOk(token) || !(await allow(`me:${clientKey(request)}`, 60, 60 * 60 * 1000))) {
    return redirectTo(request, tokenOk(token) ? `${home}?notice=slow` : "/");
  }
  const rows = await sql<{ id: string; status: string; tournament_id: string }>(`select id, status, tournament_id from registrations where edit_token = $1`, [token]);
  const row = rows[0];
  if (!row) return redirectTo(request, "/");
  const form = await request.formData();
  const intent = field(form, "intent");

  if (intent === "withdraw") {
    if ((row.status !== "registered" && row.status !== "waitlist") || form.get("confirm") !== "on") return redirectTo(request, `${home}?notice=invalid`);
    await sql(`update registrations set status = 'withdrawn' where id = $1`, [row.id]);
    return redirectTo(request, `${home}?notice=withdrawn`);
  }
  if (intent === "rejoin") {
    const settings = await getSettings(row.tournament_id);
    if (row.status !== "withdrawn" || !settings.registrationOpen) return redirectTo(request, `${home}?notice=closed`);
    const active = await sql<{ n: number | string }>(`select count(*)::int as n from registrations where tournament_id = $1 and status in ('registered', 'sold')`, [row.tournament_id]);
    const next = Number(active[0]?.n ?? 0) >= settings.maxPlayers ? "waitlist" : "registered";
    await sql(`update registrations set status = $1 where id = $2`, [next, row.id]);
    return redirectTo(request, `${home}?notice=rejoined`);
  }
  if (intent !== "edit") return redirectTo(request, `${home}?notice=invalid`);

  const checked = await checkEntry(form, { tournamentId: row.tournament_id, exceptId: row.id, photoRequired: false, checkDomain: true });
  if (!checked.entry) return redirectTo(request, `${home}?notice=${checked.problem}`);
  try {
    await updatePlayer(row.id, checked.entry.player);
    if (checked.entry.photo) await storePhoto(row.id, checked.entry.photo);
  } catch (error) {
    return redirectTo(request, `${home}?notice=${isUniqueViolation(error) ? "taken" : "invalid"}`);
  }
  return redirectTo(request, `${home}?notice=saved`);
}
