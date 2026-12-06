import "server-only";

import { logAction } from "@/lib/audit";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { managedTournamentId } from "@/lib/tournaments";

function back(request: Request, notice: string) {
  return redirectTo(request, `/desk?tab=points&notice=${notice}`);
}

async function balanceOf(phone: string): Promise<number | null> {
  const known = await sql<{ phone: string }>(`select phone from registrations where phone = $1 union select phone from csp_entries where phone = $1 limit 1`, [phone]);
  if (!known[0]) return null;
  const rows = await sql<{ balance: number | string }>(
    `select (coalesce((select sum(auction_price) from registrations where phone = $1 and status = 'sold'), 0)
           + coalesce((select sum(amount) from csp_entries where phone = $1), 0))::int as balance`,
    [phone],
  );
  return Number(rows[0]?.balance ?? 0);
}

export async function cspAction(request: Request, form: FormData) {
  const intent = field(form, "intent");
  const phone = field(form, "phone");
  const note = field(form, "note").slice(0, 120);
  const balance = /^\d{10}$/.test(phone) ? await balanceOf(phone) : null;
  if (balance == null) return back(request, "invalid");
  const tid = await managedTournamentId();
  const amount = Number(field(form, "amount"));

  if (intent === "clear") {
    if (balance <= 0) return back(request, "csp_zero");
    await sql(`insert into csp_entries (phone, amount, kind, note, tournament_id) values ($1, $2, 'cleared', $3, $4)`, [phone, -balance, note, tid]);
    await logAction("Cleared CSP", `${phone}: ${balance} CSP`);
    return back(request, "csp_cleared");
  }

  if (!Number.isInteger(amount) || amount < 1 || amount > 1000000) return back(request, "csp_amount");

  if (intent === "use") {
    if (amount > balance) return back(request, "csp_over");
    await sql(`insert into csp_entries (phone, amount, kind, note, tournament_id) values ($1, $2, 'used', $3, $4)`, [phone, -amount, note, tid]);
    await logAction("Used CSP", `${phone}: ${amount} CSP${note ? `, ${note}` : ""}`);
    return back(request, "csp_used");
  }

  if (intent === "add") {
    await sql(`insert into csp_entries (phone, amount, kind, note, tournament_id) values ($1, $2, 'added', $3, $4)`, [phone, amount, note, tid]);
    await logAction("Added CSP", `${phone}: ${amount} CSP${note ? `, ${note}` : ""}`);
    return back(request, "csp_added");
  }

  return back(request, "invalid");
}
