import "server-only";

import { randomUUID } from "node:crypto";
import { logAction } from "@/lib/audit";
import { BATTING, BATTING_ORDER, BOWLING, ROLES } from "@/lib/content";
import { headerMap, normalizeRow, parseCsv } from "@/lib/csv";
import { field, redirectTo } from "@/lib/http";
import { checkEntry, insertPlayer, newEditToken } from "@/lib/registration";
import { managedTournamentId } from "@/lib/tournaments";

const MAX_ROWS = 400;

function back(request: Request, notice: string) {
  return redirectTo(request, `/desk?tab=players&notice=${notice}`);
}

export async function importAction(request: Request, form: FormData) {
  const upload = form.get("file");
  const pasted = field(form, "text");
  const text = upload instanceof File && upload.size > 0 ? (upload.size > 1_000_000 ? "" : await upload.text()) : pasted;
  const rows = parseCsv(text);
  if (rows.length < 2) return back(request, "import_empty");
  if (rows.length - 1 > MAX_ROWS) return back(request, "import_big");
  const columns = headerMap(rows[0]);
  if (columns.full_name === undefined || columns.phone === undefined || columns.email === undefined) return back(request, "import_cols");

  const tid = await managedTournamentId();
  let added = 0;
  let skipped = 0;
  for (const cells of rows.slice(1)) {
    const raw: Record<string, string> = {};
    for (const [name, index] of Object.entries(columns)) raw[name] = (cells[index] ?? "").trim();
    const data = normalizeRow(raw, { roles: ROLES, batting: BATTING, order: BATTING_ORDER, bowling: BOWLING });
    const entry = new FormData();
    for (const [name, value] of Object.entries(data)) entry.set(name, value);
    const checked = await checkEntry(entry, { tournamentId: tid, photoRequired: false, checkDomain: false });
    if (!checked.entry) {
      skipped += 1;
      continue;
    }
    try {
      await insertPlayer(randomUUID(), tid, checked.entry.player, newEditToken());
      added += 1;
    } catch {
      skipped += 1;
    }
  }
  await logAction("Imported players", `${added} added, ${skipped} skipped`);
  return back(request, `imported-${added}-${skipped}`);
}
