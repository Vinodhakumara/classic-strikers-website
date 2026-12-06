import { Radio, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function CornerRibbon({ kind, color, className }: { kind: "sold" | "live"; color?: string; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute top-0 right-0 size-[4.5rem] overflow-hidden", className)}>
      <span
        className={cn(
          "absolute top-[0.7rem] -right-[1.5rem] w-[6.4rem] rotate-45 py-0.5 text-center font-display text-[0.7rem] leading-4 tracking-[0.18em] uppercase shadow-md",
          kind === "sold" ? "text-[#1c1412]" : "bg-[#c0392b] text-white",
        )}
        style={{ backgroundColor: kind === "sold" ? color : undefined }}
      >
        {kind === "sold" ? "Sold" : "Live"}
      </span>
    </div>
  );
}

export function StatusTag({ kind, amount, className }: { kind: "highest" | "live"; amount?: string; className?: string }) {
  return (
    <span
      className={cn(
        "pointer-events-none inline-flex items-center gap-1 px-1.5 py-0.5 font-display text-[0.65rem] leading-4 tracking-[0.12em] uppercase shadow-md",
        kind === "highest" ? "bg-[#d4a72c] text-[#1c1412]" : "bg-[#c0392b] text-white",
        className,
      )}
    >
      {kind === "highest" ? <Star className="size-3 fill-current" aria-hidden="true" /> : <Radio className="size-3" aria-hidden="true" />}
      {kind === "highest" ? "Highest bid" : "On the block"}
      {amount ? <span className="tabular-nums">{amount}</span> : null}
    </span>
  );
}
