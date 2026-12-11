import { Button } from "@/components/ui/button";
import type { CheckInPerson } from "@/lib/extras";
import type { Series } from "@/lib/data";

export function CheckInTab({ people, series, q }: { people: CheckInPerson[]; series: Series; q: string }) {
  const here = people.filter((person) => person.checkedIn).length;
  const needle = q.trim().toLowerCase();
  const shown = needle ? people.filter((person) => person.name.toLowerCase().includes(needle) || person.phone.includes(needle)) : people;
  const sideName = (team: number | null) => (team === 1 ? series.sides[0].name : team === 2 ? series.sides[1].name : "");
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border border-foreground/15 bg-card p-4">
        <p className="font-serif text-2xl">
          {here} of {people.length} here
        </p>
        <form method="get" action="/desk" className="flex items-end gap-2">
          <input type="hidden" name="tab" value="checkin" />
          <label className="grid gap-1 text-xs">
            Find a player
            <input name="q" defaultValue={q} placeholder="Name or phone" className="h-10 border border-input bg-card px-2 text-base" />
          </label>
          <Button type="submit" variant="outline" className="h-10 bg-card">
            Search
          </Button>
        </form>
        <form action="/api/desk/checkin" method="post">
          <input type="hidden" name="intent" value="reset" />
          <Button type="submit" variant="outline" className="h-10 bg-card">
            Clear everyone for a new day
          </Button>
        </form>
      </div>
      <ul className="grid gap-2">
        {shown.map((person) => (
          <li key={person.id} className="flex items-center justify-between gap-3 border border-foreground/15 bg-card px-3 py-2">
            <span>
              <span className="font-medium">{person.name}</span>
              <span className="block text-xs text-muted-foreground">
                {person.phone}
                {sideName(person.team) ? ` · ${sideName(person.team)}` : ""}
              </span>
            </span>
            <form action="/api/desk/checkin" method="post">
              <input type="hidden" name="id" value={person.id} />
              <input type="hidden" name="q" value={q} />
              <Button type="submit" variant={person.checkedIn ? "default" : "outline"} className="h-11 min-w-28">
                {person.checkedIn ? "Here" : "Check in"}
              </Button>
            </form>
          </li>
        ))}
        {shown.length === 0 ? <li className="text-sm text-muted-foreground">Nobody matches.</li> : null}
      </ul>
    </div>
  );
}
