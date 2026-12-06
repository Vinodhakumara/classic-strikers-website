import { Layers, Shuffle, X } from "lucide-react";
import { selectClass } from "@/components/field";
import { Button } from "@/components/ui/button";
import type { AdminPlayer, AuctionGroup } from "@/lib/data";

const statusLabel: Record<string, string> = { registered: "in pool", sold: "placed", waitlist: "waiting list" };

export function GroupsPanel({ groups, players }: { groups: AuctionGroup[]; players: AdminPlayer[] }) {
  const active = players.filter((player) => player.status !== "withdrawn");
  const loose = active.filter((player) => player.groupId == null);
  const looseInPool = loose.filter((player) => player.status === "registered").length;

  return (
    <section className="grid gap-4 border-2 border-foreground bg-card p-4" aria-label="Auction groups">
      <div>
        <h2 className="flex items-center gap-2 font-serif text-2xl">
          <Layers className="size-6" aria-hidden="true" /> Auction groups
        </h2>
        <p className="text-sm text-muted-foreground">
          Split the players into groups and draw from one group at a time. A player on the block shows their group name on the board screen. Groups are only for running the auction, players and visitors never see them elsewhere. These are different from the two teams players are sold to.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <form action="/api/desk/group" method="post" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="intent" value="add" />
          <label className="grid gap-1 text-xs">
            New group name
            <input name="name" required maxLength={40} placeholder="For example, Late entries" className={`${selectClass} w-44`} />
          </label>
          <Button type="submit" className="h-10">
            Add group
          </Button>
        </form>
        <form action="/api/desk/group" method="post">
          <input type="hidden" name="intent" value="split" />
          <Button type="submit" variant="outline" className="h-auto min-h-10 gap-2 bg-card py-2 whitespace-normal" disabled={looseInPool === 0 || groups.length === 0}>
            <Shuffle className="size-4 shrink-0" aria-hidden="true" /> Share the ungrouped evenly, at random ({looseInPool})
          </Button>
        </form>
      </div>

      <p className="text-sm tabular-nums">
        {loose.length} {loose.length === 1 ? "player has" : "players have"} no group yet.
        {looseInPool === 0 && loose.length === 0 ? " Everyone has a group, so there is nothing to share out." : ""}
      </p>

      <ul className="grid gap-3 lg:grid-cols-2">
        {groups.map((group) => {
          const members = active.filter((player) => player.groupId === group.id);
          const others = active.filter((player) => player.groupId !== group.id);
          return (
            <li key={group.id} className="grid content-start gap-3 border border-foreground/20 p-3">
              <form action="/api/desk/group" method="post" className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="intent" value="rename" />
                <input type="hidden" name="group_id" value={group.id} />
                <label className="grid gap-1 text-xs">
                  Group name
                  <input name="name" defaultValue={group.name} required maxLength={40} className={`${selectClass} w-44`} />
                </label>
                <Button type="submit" variant="outline" className="h-10 bg-card">
                  Rename
                </Button>
              </form>
              <p className="text-sm tabular-nums">
                {group.members} {group.members === 1 ? "player" : "players"} · {group.waiting} still in the pool
              </p>
              <details className="border border-foreground/10 px-3 py-2">
                <summary className="flex min-h-9 cursor-pointer items-center text-sm font-medium">Players in {group.name}</summary>
                {members.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nobody yet.</p> : null}
                <ul className="mt-2 grid gap-1">
                  {members.map((player) => (
                    <li key={player.id} className="flex items-center justify-between gap-2 text-sm">
                      <span>
                        {player.fullName} <span className="text-muted-foreground">· {player.role} · {statusLabel[player.status] ?? player.status}</span>
                      </span>
                      <form action="/api/desk/group" method="post">
                        <input type="hidden" name="intent" value="assign" />
                        <input type="hidden" name="id" value={player.id} />
                        <input type="hidden" name="group_id" value="" />
                        <button type="submit" className="inline-flex size-9 items-center justify-center border border-foreground/20 hover:bg-muted" aria-label={`Take ${player.fullName} out of ${group.name}`}>
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              </details>
              <form action="/api/desk/group" method="post" className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="intent" value="assign" />
                <input type="hidden" name="group_id" value={group.id} />
                <label className="grid gap-1 text-xs">
                  Add a player
                  <select name="id" required defaultValue="" className={`${selectClass} w-56 max-w-full`} disabled={others.length === 0}>
                    <option value="" disabled>
                      Choose a player
                    </option>
                    {others.map((player) => (
                      <option key={player.id} value={player.id}>
                        {player.fullName} · {player.role}
                        {player.groupId ? ` (in ${groups.find((item) => item.id === player.groupId)?.name ?? "another group"})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <Button type="submit" variant="outline" className="h-10 bg-card" disabled={others.length === 0}>
                  Add
                </Button>
              </form>
              <details className="border border-destructive/30 px-3 py-2">
                <summary className="flex min-h-9 cursor-pointer items-center text-sm text-destructive">Remove this group…</summary>
                <p className="mt-2 text-sm">Its {group.members} players stay in the auction but are left without a group.</p>
                <form action="/api/desk/group" method="post" className="mt-2">
                  <input type="hidden" name="intent" value="remove" />
                  <input type="hidden" name="group_id" value={group.id} />
                  <Button type="submit" variant="outline" className="h-10 bg-card">
                    Yes, remove {group.name}
                  </Button>
                </form>
              </details>
            </li>
          );
        })}
      </ul>
      {groups.length === 0 ? <p className="font-serif text-lg">No groups yet. Add one above.</p> : null}
    </section>
  );
}
