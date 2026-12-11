import { AlertTriangle } from "lucide-react";
import { csp } from "@/lib/content";
import { cn } from "@/lib/utils";

export function LowPurse({ left, className }: { left: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 bg-[#c0392b] px-2.5 py-1 text-xs font-bold tracking-[0.1em] text-white uppercase",
        className,
      )}
    >
      <AlertTriangle className="size-3.5" aria-hidden="true" />
      Low money · {csp(left)} left
    </span>
  );
}
