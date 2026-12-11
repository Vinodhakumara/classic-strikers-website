import { Button } from "@/components/ui/button";
import { selectClass } from "@/components/field";
import type { Series } from "@/lib/data";
import type { LiveMatch } from "@/lib/live";

function Hidden({ id, intent }: { id: string; intent: string }) {
  return (
    <>
      <input type="hidden" name="match_id" value={id} />
      <input type="hidden" name="intent" value={intent} />
    </>
  );
}

function Plain({ id, intent, label, variant = "outline" }: { id: string; intent: string; label: string; variant?: "outline" | "default" }) {
  return (
    <form action="/api/desk/live" method="post">
      <Hidden id={id} intent={intent} />
      <Button type="submit" variant={variant} className="h-11 bg-card">
        {label}
      </Button>
    </form>
  );
}

function PersonSelect({ label, name, people, value }: { label: string; name: string; people: { id: string; name: string }[]; value: string }) {
  return (
    <label className="grid gap-1 text-xs">
      {label}
      <select name={name} defaultValue={people.some((person) => person.id === value) ? value : ""} className={selectClass}>
        <option value="">Not recorded</option>
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Scorecard({ match }: { match: LiveMatch }) {
  const desk = match.desk;
  if (!desk || desk.lines.length === 0) return null;
  const batters = desk.lines.filter((line) => line.balls > 0).sort((a, b) => b.runs - a.runs);
  const bowlers = desk.lines.filter((line) => line.bowled > 0).sort((a, b) => b.wickets - a.wickets || a.conceded - b.conceded);
  return (
    <div className="grid gap-3 border-t border-foreground/15 pt-3 text-sm md:grid-cols-2">
      <div>
        <p className="mb-1 text-xs tracking-[0.14em] text-muted-foreground uppercase">Batting</p>
        {batters.map((line) => (
          <p key={line.id} className="flex justify-between gap-3">
            <span>
              {line.name}
              {line.out ? "" : "*"}
            </span>
            <span className="tabular-nums">
              {line.runs} ({line.balls})
            </span>
          </p>
        ))}
      </div>
      <div>
        <p className="mb-1 text-xs tracking-[0.14em] text-muted-foreground uppercase">Bowling</p>
        {bowlers.map((line) => (
          <p key={line.id} className="flex justify-between gap-3">
            <span>{line.name}</span>
            <span className="tabular-nums">
              {line.wickets}-{line.conceded} ({Math.floor(line.bowled / 6)}.{line.bowled % 6})
            </span>
          </p>
        ))}
      </div>
      {match.finished && desk.suggestion ? (
        <form action="/api/desk/live" method="post" className="flex flex-wrap items-center gap-3 md:col-span-2">
          <Hidden id={match.id} intent="motm" />
          <input type="hidden" name="player_id" value={desk.suggestion.id} />
          <p>
            Suggested man of the match: <strong>{desk.suggestion.name}</strong> ({desk.suggestion.summary})
          </p>
          <Button type="submit" variant="outline" className="h-10 bg-card">
            Set as man of the match
          </Button>
        </form>
      ) : null}
    </div>
  );
}

function Pad({ match }: { match: LiveMatch }) {
  const score = match.scores[match.innings];
  return (
    <form action="/api/desk/live" method="post" className="grid gap-3">
      <Hidden id={match.id} intent="ball" />
      {match.desk && (match.desk.squads[1].length > 0 || match.desk.squads[2].length > 0) ? (
        <div className="grid gap-2 sm:grid-cols-3">
          <PersonSelect label="On strike" name="batter_id" people={match.desk.squads[match.battingTeam as 1 | 2]} value={match.desk.crease.striker} />
          <PersonSelect label="Other batter" name="partner_id" people={match.desk.squads[match.battingTeam as 1 | 2]} value={match.desk.crease.partner} />
          <PersonSelect label="Bowler" name="bowler_id" people={match.desk.squads[(3 - match.battingTeam) as 1 | 2]} value={match.desk.crease.bowler} />
        </div>
      ) : null}
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-1 text-xs tracking-[0.14em] text-muted-foreground uppercase">This ball is</legend>
        {[
          ["", "Normal"],
          ["wd", "Wide"],
          ["nb", "No ball"],
          ["b", "Byes"],
          ["lb", "Leg byes"],
        ].map(([value, label]) => (
          <label key={value} className="flex min-h-11 items-center gap-2 border border-foreground/25 bg-card px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground">
            <input type="radio" name="extra" value={value} defaultChecked={value === ""} className="size-4 accent-primary" />
            {label}
          </label>
        ))}
        <label className="flex min-h-11 items-center gap-2 border border-destructive/50 bg-card px-3 text-sm has-[:checked]:bg-destructive has-[:checked]:text-white">
          <input type="checkbox" name="wicket" className="size-4 accent-destructive" />
          Wicket
        </label>
      </fieldset>
      <div className="grid grid-cols-7 gap-2" role="group" aria-label="Runs">
        {[0, 1, 2, 3, 4, 5, 6].map((runs) => (
          <button key={runs} type="submit" name="runs" value={runs} className="h-14 border-2 border-foreground bg-card font-display text-2xl hover:bg-primary hover:text-primary-foreground">
            {runs}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Pick the batters and bowler (optional, they are remembered and swap on odd runs and at the end of an over), pick what kind of ball it was, then tap the runs. Wide and no ball add one automatically. Now: {score.runs}/{score.wickets} after {score.overs} overs.
      </p>
    </form>
  );
}

function Card({ match, series }: { match: LiveMatch; series: Series }) {
  const [first, second] = series.sides;
  const names: Record<number, string> = { 1: first.name, 2: second.name };
  const score = match.scores[match.innings];
  const over = match.finished || (match.innings === 1 && (score.wickets >= match.maxWickets || (match.overs > 0 && score.legalBalls >= match.overs * 6)));
  return (
    <section className="grid gap-4 border-2 border-foreground bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-serif text-2xl">{match.label}</h3>
        <span className="text-sm text-muted-foreground">
          {match.overs} overs · {match.maxWickets} wickets · {names[match.firstTeam]} bat first
        </span>
      </div>
      <p className="font-display text-3xl tabular-nums">
        {names[match.battingTeam]} {score.runs}/{score.wickets} <span className="text-lg text-muted-foreground">({score.overs} ov)</span>
      </p>
      {match.innings === 2 && match.target != null ? (
        <p className="text-sm font-medium">
          {match.finished ? match.result : `Target ${match.target}. Need ${match.need} from ${match.ballsLeft ?? "?"} balls.`}
        </p>
      ) : null}
      <p className="text-sm">This over: {score.thisOver.length > 0 ? score.thisOver.join("  ") : "no balls yet"}</p>
      {!over ? <Pad match={match} /> : <p className="border-l-4 border-primary px-3 py-2 text-sm font-medium">{match.innings === 1 ? "Innings over. Start the second innings." : match.result || "Innings over. Finish the match."}</p>}
      <Scorecard match={match} />
      <div className="flex flex-wrap gap-2">
        <Plain id={match.id} intent="undo" label="Undo last ball" />
        {match.innings === 1 ? <Plain id={match.id} intent="next_innings" label="Start 2nd innings" variant={over ? "default" : "outline"} /> : <Plain id={match.id} intent="back_innings" label="Back to 1st innings" />}
        <Plain id={match.id} intent="finish" label="Finish match and save score" variant={match.finished ? "default" : "outline"} />
        <Plain id={match.id} intent="stop" label="Stop live scoring" />
      </div>
    </section>
  );
}

export function LiveTab({ matches, series }: { matches: LiveMatch[]; series: Series }) {
  const [first, second] = series.sides;
  const live = matches.filter((match) => match.isLive);
  const waiting = matches.filter((match) => !match.isLive && match.status !== "completed");
  return (
    <div className="grid gap-6">
      <p className="border-l-4 border-primary bg-card px-4 py-3 text-sm">
        Score a match ball by ball. Visitors see it on the Live page and on the home page, updating by itself. When you finish the match, the score and winner are saved to the match card.
      </p>
      {live.length === 0 ? <p className="font-serif text-lg">No match is being scored live. Start one below.</p> : null}
      {live.map((match) => (
        <Card key={match.id} match={match} series={series} />
      ))}
      <section className="grid gap-3 border border-foreground/15 bg-card p-4">
        <h2 className="font-serif text-2xl">Start live scoring</h2>
        {waiting.length === 0 ? <p className="text-muted-foreground">No upcoming match to score. Add one in the Matches tab first.</p> : null}
        {waiting.map((match) => (
          <form key={match.id} action="/api/desk/live" method="post" className="flex flex-wrap items-end gap-3 border-t border-foreground/10 pt-3">
            <Hidden id={match.id} intent="start" />
            <p className="w-full font-serif text-lg">{match.label}</p>
            <label className="grid gap-1 text-xs">
              Overs each
              <input name="overs" inputMode="numeric" required defaultValue={match.overs || 6} className="h-10 w-24 border border-input bg-card px-2 text-base" />
            </label>
            <label className="grid gap-1 text-xs">
              Wickets to end an innings
              <input name="wickets" inputMode="numeric" required defaultValue={match.maxWickets || 10} className="h-10 w-24 border border-input bg-card px-2 text-base" />
            </label>
            <label className="grid gap-1 text-xs">
              Bats first
              <select name="first_team" className={`${selectClass} w-56`} defaultValue={String(match.firstTeam)}>
                <option value="1">{first.name}</option>
                <option value="2">{second.name}</option>
              </select>
            </label>
            <Button type="submit" className="h-10">
              {match.isLive ? "Restart" : "Start"}
            </Button>
          </form>
        ))}
      </section>
    </div>
  );
}
