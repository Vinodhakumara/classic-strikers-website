import "server-only";

import { randomUUID } from "node:crypto";
import { logAction } from "@/lib/audit";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { managedTournamentId } from "@/lib/tournaments";

function back(request: Request, notice: string) {
  return redirectTo(request, `/desk?tab=polls&notice=${notice}`);
}

export async function pollAction(request: Request, form: FormData) {
  const intent = field(form, "intent");
  const tid = await managedTournamentId();

  if (intent === "create") {
    const question = field(form, "question").slice(0, 160);
    const options = field(form, "options")
      .split("\n")
      .map((line) => line.trim().slice(0, 60))
      .filter(Boolean);
    if (question.length < 5 || options.length < 2 || options.length > 6 || new Set(options.map((item) => item.toLowerCase())).size !== options.length) {
      return back(request, "poll_invalid");
    }
    const count = await sql<{ n: number }>(`select count(*)::int as n from polls where tournament_id = $1`, [tid]);
    if ((count[0]?.n ?? 0) >= 30) return back(request, "poll_full");
    await sql(`insert into polls (id, tournament_id, question, options) values ($1, $2, $3, $4::jsonb)`, [randomUUID(), tid, question, JSON.stringify(options)]);
    await logAction("Poll created", question);
    return back(request, "saved");
  }

  const id = field(form, "id");
  if (!idOk(id)) return back(request, "invalid");
  if (intent === "toggle") {
    await sql(`update polls set open = not open where id = $1 and tournament_id = $2`, [id, tid]);
    return back(request, "saved");
  }
  if (intent === "remove") {
    await sql(`delete from polls where id = $1 and tournament_id = $2`, [id, tid]);
    await logAction("Poll removed", id);
    return back(request, "removed");
  }
  return back(request, "invalid");
}
