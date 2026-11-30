"use client";

import { SlidersHorizontal, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { selectClass } from "@/components/field";
import { PlayerTile, tileGrid } from "@/components/player-card";
import type { AuctionMarks, PublicPlayer } from "@/lib/data";

type Group = { id: number; name: string };

export function RosterBrowser({ players, groups, marks }: { players: PublicPlayer[]; groups: Group[]; marks: AuctionMarks }) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [group, setGroup] = useState("");
  const [sort, setSort] = useState("name");
  const [more, setMore] = useState(false);
  const active = [role, group, sort !== "name" ? sort : ""].filter(Boolean).length;

  const roles = useMemo(() => [...new Set(players.map((player) => player.role))].sort(), [players]);
  const groupName = useMemo(() => new Map(groups.map((item) => [item.id, item.name])), [groups]);

  const shown = useMemo(() => {
    const text = query.trim().toLowerCase();
    const list = players.filter((player) => {
      if (text && !player.fullName.toLowerCase().includes(text)) return false;
      if (role && player.role !== role) return false;
      if (group === "none" && player.status === "sold") return false;
      if (group && group !== "none" && player.teamId !== Number(group)) return false;
      return true;
    });
    const by: Record<string, (a: PublicPlayer, b: PublicPlayer) => number> = {
      name: (a, b) => a.fullName.localeCompare(b.fullName),
      price: (a, b) => (b.auctionPrice ?? -1) - (a.auctionPrice ?? -1) || a.fullName.localeCompare(b.fullName),
      runs: (a, b) => (b.stats.runs ?? -1) - (a.stats.runs ?? -1) || a.fullName.localeCompare(b.fullName),
      wickets: (a, b) => (b.stats.wickets ?? -1) - (a.stats.wickets ?? -1) || a.fullName.localeCompare(b.fullName),
    };
    return [...list].sort(by[sort] ?? by.name);
  }, [players, query, role, group, sort]);

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 border border-foreground/15 bg-card p-4 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <label className="grid gap-1 text-sm md:text-xs">
          Search by name
          <span className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className={`${selectClass} pl-9`}
              placeholder="Type a player name"
              type="search"
            />
          </span>
        </label>
        <button
          type="button"
          className="flex h-11 items-center justify-center gap-2 border border-foreground/25 bg-background px-4 text-sm font-medium md:hidden"
          aria-expanded={more}
          onClick={() => setMore((value) => !value)}
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          {more ? "Hide filters" : `Filters and sort${active > 0 ? ` (${active})` : ""}`}
        </button>
        <div className={`${more ? "grid" : "hidden"} gap-3 md:contents`}>
        <label className="grid gap-1 text-sm md:text-xs">
          Role
          <select value={role} onChange={(event) => setRole(event.target.value)} className={selectClass}>
            <option value="">All roles</option>
            {roles.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm md:text-xs">
          Group
          <select value={group} onChange={(event) => setGroup(event.target.value)} className={selectClass}>
            <option value="">Everyone</option>
            {groups.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
            <option value="none">Not placed yet</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm md:text-xs">
          Sort by
          <select value={sort} onChange={(event) => setSort(event.target.value)} className={selectClass}>
            <option value="name">Name</option>
            <option value="price">Auction price</option>
            <option value="runs">Runs</option>
            <option value="wickets">Wickets</option>
          </select>
        </label>
        </div>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {shown.length} of {players.length} players
      </p>
      {shown.length === 0 ? (
        <p className="font-serif text-xl">No player matches. Clear a filter to see more.</p>
      ) : (
        <div className={tileGrid}>
          {shown.map((player) => (
            <PlayerTile
              key={player.id}
              player={player}
              marks={marks}
              group={player.teamId != null && player.status === "sold" ? groupName.get(player.teamId) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
