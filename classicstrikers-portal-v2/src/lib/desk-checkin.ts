import "server-only";

import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { managedTournamentId } from "@/lib/tournaments";

export async function checkinAction(request: Request, form: FormData) {
  const q = field(form, "q");
  const back = () => redirectTo(request, `/desk?tab=checkin${q ? `&q=${encodeURIComponent(q)}` : ""}`);
  const id = field(form, "id");
  const tid = await managedTournamentId();
  if (field(form, "intent") === "reset") {
    await sql(`update registrations set checked_in = false where tournament_id = $1`, [tid]);
    return back();
  }
  if (!idOk(id)) return back();
  await sql(`update registrations set checked_in = not checked_in where id = $1 and tournament_id = $2`, [id, tid]);
  return back();
}
