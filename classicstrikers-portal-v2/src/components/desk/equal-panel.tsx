import { Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { csp } from "@/lib/content";
import type { AdminPlayer, Board, Settings } from "@/lib/data";

export function EqualPanel({ board, pool, settings, onBlock }: { board: Board; pool: AdminPlayer[]; settings: Settings; onBlock: boolean }) {
  const unsold = pool.filter((player) => player.unsoldCount > 0);

  return (
    <section className="grid gap-3 border-2 border-foreground bg-card p-4" aria-label="Equal groups">
      <div>
        <h2 className="flex items-center gap-2 font-serif text-2xl">
          <Scale className="size-6" aria-hidden="true" /> Equal groups
        </h2>
        <p className="text-sm text-muted-foreground">
          Rule: both groups should end with the same number of players. The desk does not enforce it. Players nobody buys go on the unsold list, and either group can pick from it at the end.
        </p>
      </div>
      {unsold.length > 0 ? (
        <ul className="grid gap-2">
          {unsold.map((player) => (
            <li key={player.id} className="flex flex-wrap items-center justify-between gap-2 border border-foreground/15 px-3 py-2">
              <span className="text-sm">
                <strong>{player.fullName}</strong> <span className="text-muted-foreground">· {player.role}</span>
              </span>
              <form action="/api/desk/auction" method="post" className="flex flex-wrap gap-2">
                <input type="hidden" name="intent" value="pick" />
                <input type="hidden" name="id" value={player.id} />
                <input type="hidden" name="price" value={settings.basePrice} />
                {board.sides.map((side) => (
                  <Button key={side.id} type="submit" name="team_id" value={side.id} variant="outline" className="h-10 bg-card" disabled={onBlock}>
                    {side.name} picks for {csp(settings.basePrice)}
                  </Button>
                ))}
              </form>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
