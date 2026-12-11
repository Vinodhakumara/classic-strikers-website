import { AreaField, Choice, TextField } from "@/components/field";
import { PhotoInput } from "@/components/photo-input";
import { BATTING, BATTING_ORDER, BOWLING, ROLES } from "@/lib/content";
import type { AdminPlayer } from "@/lib/data";

type Defaults = Partial<AdminPlayer>;

function text(value: number | null | undefined): string {
  return value == null ? "" : String(value);
}

function Tiles({
  legend,
  name,
  options,
  value,
  prefix,
}: {
  legend: string;
  name: string;
  options: readonly string[];
  value?: string;
  prefix: string;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((option, index) => (
          <label key={option} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option}
              defaultChecked={value === option}
              required
              id={`${prefix}-${name}-${index}`}
              className="peer sr-only"
            />
            <span className="flex h-11 items-center justify-center border border-foreground/25 bg-card px-3 text-center text-sm transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 hover:bg-muted peer-checked:hover:bg-primary">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Section({ step, title, hint, children }: { step: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid min-w-0 grid-cols-1 gap-4 border-t border-foreground/15 pt-6 first:border-t-0 first:pt-0">
      <legend className="float-left mb-4 w-full">
        <span className="flex items-baseline gap-3">
          <span className="font-display text-2xl text-primary">{step}</span>
          <span className="font-serif text-2xl">{title}</span>
        </span>
        {hint ? <span className="mt-1 block text-sm text-muted-foreground">{hint}</span> : null}
      </legend>
      <div className="clear-both grid min-w-0 grid-cols-1 gap-4">{children}</div>
    </fieldset>
  );
}

export function PlayerFields({ prefix, player }: { prefix: string; player?: Defaults }) {
  return <>{PlayerSections({ prefix, player })}</>;
}

export function PlayerSections({ prefix, player }: { prefix: string; player?: Defaults }) {
  const s = player?.stats;
  return [
      <Section key="1" step="1" title="Player details">
        <TextField id={`${prefix}-name`} label="Full name" name="full_name" defaultValue={player?.fullName} required autoComplete="name" maxLength={80} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id={`${prefix}-phone`}
            label="Mobile number (as on CricHeroes)"
            name="phone"
            type="tel"
            defaultValue={player?.phone}
            required
            autoComplete="tel"
            inputMode="tel"
            placeholder="10-digit mobile number"
            maxLength={20}
          />
          <TextField id={`${prefix}-email`} label="Email" name="email" type="email" placeholder="you@gmail.com" defaultValue={player?.email} required autoComplete="email" inputMode="email" maxLength={120} />
        </div>
        <PhotoInput
          required={!player}
          label={player ? "Photo (choose a new one to replace it)" : "Your photo"}
          currentUrl={player?.photoV != null && player.id ? `/api/photo/${player.id}?v=${player.photoV}` : undefined}
        />
        <TextField id={`${prefix}-area`} label="Area you play from (optional)" name="area" defaultValue={player?.area} autoComplete="address-level2" maxLength={80} />
      </Section>,

      <Section key="2" step="2" title="Playing profile" hint="This is what the groups see when they bid for you.">
        <Tiles legend="Primary playing role" name="role" options={ROLES} value={player?.role} prefix={prefix} />
        <Tiles legend="Batting style" name="batting" options={BATTING} value={player?.batting} prefix={prefix} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Choice id={`${prefix}-order`} label="Batting order preference" name="batting_order" options={BATTING_ORDER} defaultValue={player?.battingOrder} required />
          <Choice id={`${prefix}-bowling`} label="Bowling style (if you bowl)" name="bowling" options={BOWLING} defaultValue={player?.bowling} placeholder="Not applicable" />
        </div>
      </Section>,

      <Section key="3" step="3" title="CricHeroes stats" hint="Copy these from your CricHeroes profile. Leave a box empty if it does not apply to you.">
        <TextField id={`${prefix}-profile`} label="CricHeroes profile link (optional)" name="ch_profile" inputMode="url" autoComplete="off" defaultValue={s?.profile} placeholder="https://chshare.link/player/..." maxLength={200} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField id={`${prefix}-matches`} label="Matches" name="ch_matches" defaultValue={text(s?.matches)} inputMode="numeric" maxLength={5} />
          <TextField id={`${prefix}-runs`} label="Runs" name="ch_runs" defaultValue={text(s?.runs)} inputMode="numeric" maxLength={6} />
          <TextField id={`${prefix}-hs`} label="Highest score" name="ch_high_score" defaultValue={s?.highScore} maxLength={10} placeholder="87*" />
          <TextField id={`${prefix}-avg`} label="Batting average" name="ch_bat_avg" defaultValue={text(s?.battingAvg)} inputMode="decimal" maxLength={7} />
          <TextField id={`${prefix}-sr`} label="Strike rate" name="ch_strike_rate" defaultValue={text(s?.strikeRate)} inputMode="decimal" maxLength={7} />
          <TextField id={`${prefix}-wkts`} label="Wickets" name="ch_wickets" defaultValue={text(s?.wickets)} inputMode="numeric" maxLength={5} />
          <TextField id={`${prefix}-eco`} label="Economy" name="ch_economy" defaultValue={text(s?.economy)} inputMode="decimal" maxLength={6} />
          <TextField id={`${prefix}-best`} label="Best bowling" name="ch_best_bowling" defaultValue={s?.bestBowling} maxLength={10} placeholder="4/12" />
        </div>
        <AreaField id={`${prefix}-notes`} label="Anything else the organisers should know (optional)" name="notes" defaultValue={player?.notes} rows={3} maxLength={400} />
      </Section>,
  ];
}
