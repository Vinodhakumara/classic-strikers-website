"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  const timer = setInterval(callback, 1000);
  return () => clearInterval(timer);
}

export function Countdown({ target, label }: { target: number; label: string }) {
  const now = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 1000), () => 0);
  const left = now === 0 ? null : target / 1000 - now;
  if (left !== null && left <= 0) return null;
  const parts =
    left === null
      ? null
      : [
          ["Days", Math.floor(left / 86400)],
          ["Hours", Math.floor((left % 86400) / 3600)],
          ["Min", Math.floor((left % 3600) / 60)],
          ["Sec", Math.floor(left % 60)],
        ];
  return (
    <div className="inline-grid gap-2 border border-[#f7f1e6]/25 bg-black/25 px-4 py-3" role="timer" aria-label={label}>
      <p className="text-[0.65rem] tracking-[0.22em] text-[#e9b8c1] uppercase">{label}</p>
      <div className="flex gap-4">
        {(parts ?? [["Days", "--"], ["Hours", "--"], ["Min", "--"], ["Sec", "--"]]).map(([name, value]) => (
          <div key={name} className="min-w-10 text-center">
            <p className="font-display text-3xl tabular-nums">{typeof value === "number" ? String(value).padStart(2, "0") : value}</p>
            <p className="text-[0.6rem] tracking-[0.18em] text-[#f7f1e6]/70 uppercase">{name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
