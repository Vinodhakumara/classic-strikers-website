import { randomUUID } from "node:crypto";
import { isUniqueViolation } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, forbidden, originOk, redirectTo } from "@/lib/http";
import { storePhoto } from "@/lib/photo";
import { getSettings } from "@/lib/data";
import { allow, clientKey } from "@/lib/rate";
import { checkEntry, insertPlayer, newEditToken } from "@/lib/registration";

export async function POST(request: Request) {
  if (!originOk(request)) return forbidden();
  if (!(await allow(`register:${clientKey(request)}`, 40, 60 * 60 * 1000))) {
    return redirectTo(request, "/register?notice=slow");
  }
  const form = await request.formData();
  if (field(form, "hp_field") !== "") return redirectTo(request, "/register?notice=sent");
  if (form.get("accept_rules") !== "on") return redirectTo(request, "/register?notice=rules");
  if (form.get("accept_photo") !== "on") return redirectTo(request, "/register?notice=consent");

  const settings = await getSettings();
  if (!settings.registrationOpen) return redirectTo(request, "/register?notice=closed");

  const tally = await sql<{ total: number | string; active: number | string }>(
    `select count(*)::int as total, count(*) filter (where status in ('registered', 'sold'))::int as active from registrations`,
  );
  if (Number(tally[0]?.total ?? 0) >= 2000) return redirectTo(request, "/register?notice=full");
  const waitlisted = Number(tally[0]?.active ?? 0) >= settings.maxPlayers;

  const checked = await checkEntry(form, { photoRequired: true, checkDomain: true });
  if (!checked.entry?.photo) return redirectTo(request, `/register?notice=${checked.problem ?? "photo"}`);

  const id = randomUUID();
  const token = newEditToken();
  try {
    await insertPlayer(id, checked.entry.player, token, waitlisted ? "waitlist" : "registered");
  } catch (error) {
    if (isUniqueViolation(error)) return redirectTo(request, "/register?notice=taken");
    console.error("registration failed");
    return redirectTo(request, "/register?notice=invalid");
  }
  try {
    await storePhoto(id, checked.entry.photo);
  } catch {
    console.error("photo save failed");
    await sql(`delete from registrations where id = $1`, [id]);
    return redirectTo(request, "/register?notice=photo");
  }
  return redirectTo(request, `/register/done?t=${token}`);
}
