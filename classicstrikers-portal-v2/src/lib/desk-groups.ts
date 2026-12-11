import "server-only";

import { randomUUID } from "node:crypto";
import { logAction } from "@/lib/audit";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { field, redirectTo } from "@/lib/http";
import { managedTournamentId } from "@/lib/tournaments";

export const GROUP_LIMIT = 20;

function back(request: Request, tab: string, notice: string) {
  return redirectTo(request, `/desk?tab=${tab}&notice=${notice}`);
}

export async function groupInTournament(groupId: string, tid: string): Promise<{ id: string; name: string } | null> {
  if (!idOk(groupId)) return null;
  const rows = await sql<{ id: string; name: string }>(`select id, name from auction_groups where id = $1 and tournament_id = $2`, [groupId, tid]);
  return rows[0] ?? null;
}

async function nameTaken(tid: string, name: string, exceptId = ""): Promise<boolean> {
  const rows = await sql<{ id: string }>(`select id from auction_groups where tournament_id = $1 and lower(name) = lower($2) and id <> $3 limit 1`, [tid, name, exceptId]);
  return rows.length > 0;
}

export async function groupAction(request: Request, form: FormData) {
  const intent = field(form, "intent");
  const tab = field(form, "tab") === "players" ? "players" : "auction";
  const tid = await managedTournamentId();
  const name = field(form, "name");
  const groupId = field(form, "group_id");

  if (intent === "add") {
    const count = await sql<{ n: number | string }>(`select count(*)::int as n from auction_groups where tournament_id = $1`, [tid]);
    if (Number(count[0]?.n ?? 0) >= GROUP_LIMIT) return back(request, tab, "group_full");
    if (name.length < 1 || name.length > 40) return back(request, tab, "group_name");
    if (await nameTaken(tid, name)) return back(request, tab, "group_dup");
    await sql(
      `insert into auction_groups (id, tournament_id, name, sort)
       values ($1, $2, $3, (select coalesce(max(sort), 0) + 1 from auction_groups where tournament_id = $2))`,
      [randomUUID(), tid, name],
    );
    await logAction("Added an auction group", name);
    return back(request, tab, "group_added");
  }

  if (intent === "split") {
    const groups = await sql<{ id: string }>(`select id from auction_groups where tournament_id = $1 order by sort, created_at`, [tid]);
    if (groups.length === 0) return back(request, tab, "invalid");
    const loose = await sql<{ id: string }>(
      `select id from registrations where tournament_id = $1 and group_id is null and status = 'registered' order by random()`,
      [tid],
    );
    if (loose.length === 0) return back(request, tab, "group_nobody");
    const targets = loose.map((_, index) => groups[index % groups.length].id);
    await sql(
      `update registrations r set group_id = d.gid
       from (select unnest($1::text[]) as pid, unnest($2::text[]) as gid) d
       where r.id = d.pid and r.tournament_id = $3`,
      [loose.map((row) => row.id), targets, tid],
    );
    await logAction("Split players across auction groups", `${loose.length} players`);
    return back(request, tab, "group_split");
  }

  if (intent === "assign") {
    const ids = [...new Set(form.getAll("id").filter((value): value is string => typeof value === "string" && idOk(value)))].slice(0, 200);
    if (ids.length === 0) return back(request, tab, "nopick");
    const target = groupId === "" ? null : await groupInTournament(groupId, tid);
    if (groupId !== "" && !target) return back(request, tab, "invalid");
    await sql(`update registrations set group_id = $1 where tournament_id = $2 and id = any($3)`, [target?.id ?? null, tid, ids]);
    await logAction(target ? "Moved players to an auction group" : "Took players out of their auction group", `${target?.name ?? "No group"}: ${ids.length} player${ids.length === 1 ? "" : "s"}`);
    return back(request, tab, target ? "group_moved" : "group_cleared");
  }

  const found = await groupInTournament(groupId, tid);
  if (!found) return back(request, tab, "invalid");

  if (intent === "rename") {
    if (name.length < 1 || name.length > 40) return back(request, tab, "group_name");
    if (await nameTaken(tid, name, found.id)) return back(request, tab, "group_dup");
    await sql(`update auction_groups set name = $2 where id = $1`, [found.id, name]);
    await logAction("Renamed an auction group", `${found.name} to ${name}`);
    return back(request, tab, "saved");
  }

  if (intent === "remove") {
    await sql(`delete from auction_groups where id = $1`, [found.id]);
    await logAction("Removed an auction group", found.name);
    return back(request, tab, "group_removed");
  }

  return back(request, tab, "invalid");
}
