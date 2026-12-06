"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { cn } from "cn";
import { beep, timeUp } from "@/components/sound";

function subscribe(callback: () => void) {
  const id = setInterval(callback, 250);
  return () => clearInterval(id);
}

const getNow = () => Math.floor(Date.now() / 250) * 250;
const getServerNow = () => 0;

function format(seconds: number): string {
  if (seconds < 60) return String(seconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function LotTimer({
  remainingMs,
  totalMs,
  size = "board",
}: {
  remainingMs: number;
  totalMs: number;
  size?: "board" | "desk";
}) {
  const now = useSyncExternalStore(subscribe, getNow, getServerNow);
  const [anchor, setAnchor] = useState({ key: remainingMs, at: now });
  if ((anchor.key !== remainingMs || anchor.at === 0) && now !== 0) setAnchor({ key: remainingMs, at: now });

  const left = anchor.at === 0 ? Math.max(0, remainingMs) : Math.max(0, remainingMs - (now - anchor.at));
  const seconds = Math.ceil(left / 1000);
  const over = left <= 0;
  const urgent = !over && seconds <= 5;
  const warning = !over && seconds <= 10;
  const label = over ? "Time! The desk will close the bid." : urgent ? "Going, going…" : warning ? "Last seconds" : "Bidding open";
  const share = Math.min(1, left / Math.max(totalMs, 1));

  useEffect(() => {
    if (size !== "board" || anchor.at === 0) return;
    if (over) timeUp();
    else if (seconds <= 5) beep();
  }, [seconds, over, size, anchor.at]);

  return (
    <div role="timer" aria-live="off" className="grid gap-2">
      {size === "board" && (urgent || over) ? (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 animate-pulse border-8 border-[#ff6b6b]/70" />
      ) : null}
      <p className={cn("tracking-[0.3em] uppercase", size === "board" ? "text-xs text-(--hero-accent) sm:text-sm" : "text-xs text-muted-foreground")}>{label}</p>
      <p
        className={cn(
          "font-display leading-none tabular-nums",
          size === "board" ? "text-[clamp(1.75rem,9vw,3rem)] sm:text-6xl xl:text-7xl" : "text-5xl",
          over && (size === "board" ? "text-[#ff8a8a]" : "text-red-700"),
          urgent && cn("animate-pulse", size === "board" ? "text-[#ff8a8a]" : "text-red-700"),
          warning && !urgent && (size === "board" ? "text-[#d4a72c]" : "text-amber-700"),
        )}
      >
        {over ? "0" : format(seconds)}
        <span className={cn("ml-2 font-sans tracking-normal", size === "board" ? "text-lg sm:text-3xl" : "text-base")}>sec</span>
      </p>
      <div className={cn("h-2 w-full max-w-md overflow-hidden", size === "board" ? "bg-[#f7f1e6]/20" : "bg-muted")} aria-hidden="true">
        <div
          className={cn("h-full transition-[width] duration-300", over || urgent ? "bg-[#ff6b6b]" : warning ? "bg-[#d4a72c]" : size === "board" ? "bg-[#f7f1e6]" : "bg-primary")}
          style={{ width: `${share * 100}%` }}
        />
      </div>
    </div>
  );
}
