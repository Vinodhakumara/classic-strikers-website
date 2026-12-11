import { AutoRefresh } from "@/components/auto-refresh";
import { LiveTab } from "@/components/desk/live-tab";
import { Flash } from "@/components/flash";
import { Frame } from "@/components/frame";
import { Button } from "@/components/ui/button";
import type { Series } from "@/lib/data";
import type { LiveMatch } from "@/lib/live";

export function ScorerView({ notice, series, matches }: { notice?: string; series: Series; matches: LiveMatch[] }) {
  return (
    <Frame className="grid gap-6 py-8 [&>*]:min-w-0">
      <AutoRefresh seconds={30} idleSeconds={60} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.22em] text-primary uppercase">Scorer</p>
          <h1 className="mt-1 font-serif text-4xl">Live scoring</h1>
        </div>
        <form action="/api/desk/logout" method="post">
          <Button type="submit" variant="outline" className="h-10 bg-card">
            Sign out
          </Button>
        </form>
      </div>
      <Flash code={notice} />
      <LiveTab matches={matches} series={series} />
    </Frame>
  );
}
