import type { Views } from "@/lib/extras";

export function VisitorsTab({ views }: { views: Views }) {
  const max = views.days.reduce((best, day) => Math.max(best, day.hits), 0);
  return (
    <div className="grid gap-6">
      <p className="border-l-4 border-primary bg-card px-4 py-3 text-sm">
        Page views only: a simple count kept in your own database. No cookies, no tracking company and no personal data. {views.total} page views so far.
      </p>
      <section className="grid max-w-xl gap-2 border border-foreground/15 bg-card p-4">
        <h2 className="font-serif text-2xl">Last 14 days</h2>
        {views.days.length === 0 ? <p className="text-sm text-muted-foreground">No visits counted yet.</p> : null}
        {views.days.map((day) => (
          <div key={day.day} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-3 text-sm">
            <span>{day.day}</span>
            <span className="h-2.5 bg-muted">
              <span className="block h-full bg-primary" style={{ width: `${max ? (day.hits / max) * 100 : 0}%` }} />
            </span>
            <span className="text-right tabular-nums">{day.hits}</span>
          </div>
        ))}
      </section>
      <section className="grid max-w-xl gap-1 border border-foreground/15 bg-card p-4">
        <h2 className="font-serif text-2xl">Most viewed pages (30 days)</h2>
        {views.pages.map((page) => (
          <p key={page.path} className="flex justify-between gap-3 text-sm">
            <span className="truncate">{page.path}</span>
            <span className="tabular-nums">{page.hits}</span>
          </p>
        ))}
      </section>
    </div>
  );
}
