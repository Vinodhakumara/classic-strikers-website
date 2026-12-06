import { ImagePick } from "@/components/desk/image-pick";
import { ImagePlus, Trash2 } from "lucide-react";
import { selectClass } from "@/components/field";
import { Button } from "@/components/ui/button";
import type { Series, Theme } from "@/lib/data";
import { mediaSrc } from "@/lib/media-url";
import { hexOk, THEMES, themeById } from "@/lib/themes";

function Upload({ intent, label, hint, current, empty = "Not set. The club default is used." }: { intent: "hero" | "logo" | "team1" | "team2"; label: string; hint: string; current: string | null; empty?: string }) {
  const fromTheme = current?.startsWith("/") ?? false;
  return (
    <div className="grid gap-3 border border-foreground/15 bg-card p-4">
      <h3 className="font-serif text-xl">{label}</h3>
      <p className="text-sm text-muted-foreground">{hint}</p>
      {fromTheme ? <p className="text-sm font-medium">This picture comes with the chosen theme. Upload your own to replace it.</p> : null}
      {current ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mediaSrc(current)} alt={label} className="max-h-40 w-auto max-w-full border border-foreground/15 bg-muted object-contain p-2" />
      ) : (
        <p className="text-sm">{empty}</p>
      )}
      <form action="/api/desk/theme" method="post" encType="multipart/form-data" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="intent" value={intent} />
        <label className="grid gap-1 text-xs">
          {current ? "Replace with" : "Choose a picture"}
          <ImagePick required className={`${selectClass} w-64 max-w-full py-1.5`} />
        </label>
        <Button type="submit" variant="outline" className="h-10 gap-2 bg-card">
          <ImagePlus className="size-4" aria-hidden="true" /> Upload
        </Button>
      </form>
      {current && !fromTheme ? (
        <form action="/api/desk/theme" method="post">
          <input type="hidden" name="intent" value={`remove_${intent}`} />
          <Button type="submit" variant="outline" className="h-10 gap-2 bg-card">
            <Trash2 className="size-4" aria-hidden="true" /> Remove and use the default
          </Button>
        </form>
      ) : null}
    </div>
  );
}

export function ThemeTab({ theme, series, tournamentName, tournamentId, liveName }: { theme: Theme; series: Series; tournamentName: string; tournamentId: string; liveName: string | null }) {
  const customOn = hexOk(theme.primary);
  return (
    <div className="grid gap-6">
      {liveName != null ? (
        <section role="alert" className="grid gap-3 border-2 border-[#c0392b] bg-[#c0392b]/10 p-4">
          <p className="font-serif text-xl">The website is not showing this theme yet.</p>
          <p className="text-sm">
            You are editing <strong>{tournamentName}</strong>, but the website shows <strong>{liveName}</strong>. Pictures and colours you change here only appear on the website once this tournament is live.
          </p>
          <form action="/api/desk/tournament" method="post">
            <input type="hidden" name="intent" value="live" />
            <input type="hidden" name="tournament_id" value={tournamentId} />
            <Button type="submit" className="h-11">
              Make {tournamentName} live now
            </Button>
          </form>
        </section>
      ) : null}
      <section className="grid gap-4 border-2 border-foreground bg-card p-4" aria-label="Theme">
        <div>
          <h2 className="font-serif text-2xl">Theme for {tournamentName}</h2>
          <p className="text-sm text-muted-foreground">
            Each tournament has its own look: colours, wording and pictures. The website shows the theme of the live tournament. Switching a tournament&apos;s theme never touches its players, auctions or CSP.
          </p>
        </div>
        <form action="/api/desk/theme" method="post" className="grid gap-4">
          <input type="hidden" name="intent" value="save" />
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-medium">Choose a theme</legend>
            {THEMES.map((preset) => (
              <label key={preset.id} className="flex cursor-pointer items-start gap-3 border-2 border-foreground/15 p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                <input type="radio" name="theme" value={preset.id} defaultChecked={theme.id === preset.id} className="mt-1.5 size-5 accent-primary" />
                <span className="grid gap-2">
                  <span className="flex items-center gap-2">
                    <span className="flex">
                      {preset.swatch.map((color) => (
                        <span key={color} className="size-6 border border-foreground/20" style={{ background: color }} aria-hidden="true" />
                      ))}
                    </span>
                    <span className="font-serif text-xl">{preset.name}</span>
                  </span>
                  <span className="text-sm text-muted-foreground">{preset.about}</span>
                  <span className="text-xs text-muted-foreground">Suggested tagline: {preset.tagline}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="use_assets" defaultChecked={theme.useAssets || themeById(theme.id).assets == null} className="mt-1 size-5 accent-primary" />
            <span>
              <span className="font-medium">Also use the logos and team names that come with the theme</span>
              <span className="block text-muted-foreground">
                Only for themes that have their own, such as Panch-Parva Trophy: the tournament logo plus Agneyastra Strikers and Varunastra Warriors with their logos. Pictures you upload yourself always win over these.
              </span>
            </span>
          </label>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex min-h-10 items-center gap-2 text-sm">
              <input type="checkbox" name="use_custom" defaultChecked={customOn} className="size-5 accent-primary" /> Use my own main colour
            </label>
            <input type="color" name="primary" defaultValue={customOn ? theme.primary : themeById(theme.id).swatch[0]} className="h-10 w-16 cursor-pointer border border-foreground/25 bg-card p-1" aria-label="Main colour" />
            <p className="text-xs text-muted-foreground">Buttons, links and the home banner follow this colour. Untick to use the theme&apos;s own colours.</p>
          </div>
          <label className="grid gap-1 text-sm">
            Tagline on the home page (leave empty to use the club tagline)
            <input name="tagline" defaultValue={theme.tagline} maxLength={140} className={`${selectClass} w-full`} />
          </label>
          <label className="flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" name="suggested_tagline" className="size-5 accent-primary" /> Use the chosen theme&apos;s suggested tagline instead
          </label>
          <Button type="submit" className="h-11 w-fit">
            Save theme
          </Button>
        </form>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Upload intent="hero" label="Home banner picture" hint="Shown faintly behind the home page title. A wide or tall picture both work. It is resized to fit, up to 1600 pixels." current={theme.heroImageId} />
        <Upload intent="logo" label="Tournament logo" hint="Replaces the club crest in the header, home page and footer while this tournament is live. A transparent PNG looks best." current={theme.logoImageId} />
        {series.sides.map((side) => (
          <Upload key={side.id} intent={side.id === 1 ? "team1" : "team2"} label={`Logo for ${side.name}`} hint="Shown beside the name on the tournament table, squads, auction and board pages. A square picture or a transparent PNG looks best." current={side.logoId} empty="Not set. Only the name is shown." />
        ))}
      </section>
      <p className="text-sm text-muted-foreground">
        Names of the groups, the rules text, the panels on the home page and the news are edited in the Season, Gallery and sponsors, and News tabs, per tournament.
      </p>
    </div>
  );
}
