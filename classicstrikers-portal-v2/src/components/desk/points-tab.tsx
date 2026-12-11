import { Coins, Search } from "lucide-react";
import { selectClass } from "@/components/field";
import { Button } from "@/components/ui/button";
import { csp } from "@/lib/content";
import type { CspPerson } from "@/lib/data";

export function PointsTab({ people, query }: { people: CspPerson[]; query: string }) {
  const q = query.toLowerCase();
  const shown = people.filter((person) => q === "" || `${person.name} ${person.phone}`.toLowerCase().includes(q)).slice(0, 100);
  const total = people.reduce((sum, person) => sum + person.balance, 0);

  return (
    <div className="grid gap-4">
      <section className="grid gap-2 border-2 border-foreground bg-card p-4">
        <h2 className="flex items-center gap-2 font-serif text-2xl">
          <Coins className="size-6" aria-hidden="true" /> CSP points
        </h2>
        <p className="text-sm text-muted-foreground">
          Every sale in any tournament auction earns the player that many CSP. The points stay on the player&apos;s profile, matched by mobile number across tournaments, until you use or clear them. If a sale is undone or a player is returned to the pool, the points from it go too. Players see their balance and history on their own page.
        </p>
        <p className="font-display text-3xl tabular-nums">{csp(total)} held by players</p>
      </section>

      <form method="get" action="/desk" className="flex flex-wrap items-end gap-3 border border-foreground/15 bg-card p-4">
        <input type="hidden" name="tab" value="points" />
        <label className="grid gap-1 text-xs">
          Search name or mobile
          <input name="q" defaultValue={query} className={`${selectClass} w-64`} placeholder="Search players" />
        </label>
        <Button type="submit" className="h-10 gap-2">
          <Search className="size-4" aria-hidden="true" /> Filter
        </Button>
      </form>

      {shown.length === 0 ? <p className="font-serif text-lg">No players match.</p> : null}
      {shown.map((person) => (
        <article key={person.phone} className="grid gap-3 border border-foreground/15 bg-card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="font-serif text-2xl">{person.name}</h3>
              <p className="text-sm text-muted-foreground">
                {person.phone} · earned {csp(person.earned)} in {person.tournaments} {person.tournaments === 1 ? "sale" : "sales"}
              </p>
            </div>
            <p className="font-display text-3xl text-primary tabular-nums">{csp(person.balance)}</p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <form action="/api/desk/csp" method="post" className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="phone" value={person.phone} />
              <label className="grid gap-1 text-xs">
                CSP
                <input name="amount" inputMode="numeric" required maxLength={7} className={`${selectClass} w-24`} />
              </label>
              <label className="grid gap-1 text-xs">
                Note (optional)
                <input name="note" maxLength={120} placeholder="For example, jersey" className={`${selectClass} w-48 max-w-full`} />
              </label>
              <Button type="submit" name="intent" value="use" className="h-12 md:h-10" disabled={person.balance <= 0}>
                Use
              </Button>
              <Button type="submit" name="intent" value="add" variant="outline" className="h-12 bg-card md:h-10">
                Add
              </Button>
            </form>
            <form action="/api/desk/csp" method="post">
              <input type="hidden" name="phone" value={person.phone} />
              <input type="hidden" name="intent" value="clear" />
              <Button type="submit" variant="outline" className="h-12 bg-card md:h-10" disabled={person.balance <= 0}>
                Clear to zero
              </Button>
            </form>
          </div>
        </article>
      ))}
    </div>
  );
}
