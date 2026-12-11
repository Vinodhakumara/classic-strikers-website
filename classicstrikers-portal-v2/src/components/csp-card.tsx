import { Coins } from "lucide-react";
import { csp } from "@/lib/content";
import type { CspStatement } from "@/lib/data";

export function CspCard({ balance, statement }: { balance: number; statement?: CspStatement }) {
  return (
    <section className="grid gap-3 border border-foreground/15 bg-card p-4" aria-label="Classic Strikers points">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-serif text-2xl">
          <Coins className="size-5 text-primary" aria-hidden="true" /> CSP balance
        </h2>
        <p className="font-display text-4xl text-primary tabular-nums">{csp(balance)}</p>
      </div>
      <p className="text-sm text-muted-foreground">
        Classic Strikers points a player earns in club auctions stay on their profile across tournaments until the organisers uses or clears them.
      </p>
      {statement && statement.lines.length > 0 ? (
        <ul className="divide-y divide-foreground/10 border border-foreground/10 text-sm">
          {statement.lines.map((line, index) => (
            <li key={index} className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
              <span>
                {line.label}
                {line.at ? <span className="text-xs text-muted-foreground"> · {line.at}</span> : null}
              </span>
              <span className={`font-semibold tabular-nums ${line.amount < 0 ? "text-destructive" : ""}`}>
                {line.amount > 0 ? "+" : ""}
                {csp(line.amount)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
