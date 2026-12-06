"use client";

import { useRouter, usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PlayerPhoto } from "@/components/player-photo";
import { chime } from "@/components/sound";
import { csp } from "@/lib/content";

type CalledEvent = {
  id: number;
  kind: "sold" | "unsold";
  playerId: string;
  name: string;
  photoV: number | null;
  price: number;
  groupId: number | null;
  groupName: string;
  ageSeconds: number;
};

const SHOW_SECONDS = 5;
const POLL_MS = 4000;

export function AuctionAlerts() {
  const pathname = usePathname();
  const router = useRouter();
  const [shown, setShown] = useState<CalledEvent | null>(null);
  const seen = useRef<{ v: string; id: number } | null>(null);
  const desk = pathname.startsWith("/desk");
  const keepPage = pathname.startsWith("/register") || pathname.startsWith("/me") || pathname.startsWith("/board");

  const close = useCallback(() => setShown(null), []);

  useEffect(() => {
    if (desk) return;
    let stopped = false;

    async function poll() {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/auction/live", { cache: "no-store" });
        if (!response.ok || stopped) return;
        const data = (await response.json()) as { v: string; event: CalledEvent | null };
        const previous = seen.current;
        seen.current = { v: data.v, id: data.event?.id ?? previous?.id ?? 0 };
        if (!previous) {
          seen.current.id = data.event?.id ?? 0;
          return;
        }
        if (data.v !== previous.v && !keepPage) router.refresh();
        if (data.event && data.event.id > previous.id && data.event.ageSeconds <= 30) {
          setShown(data.event);
          if (data.event.kind === "sold") chime();
        }
      } catch {
        // the next poll tries again
      }
    }

    void poll();
    const timer = setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [desk, keepPage, router]);

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(close, SHOW_SECONDS * 1000);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [shown, close]);

  if (desk || !shown) return null;
  const sold = shown.kind === "sold";
  const color = shown.groupId === 2 ? "var(--group-2)" : "var(--group-1)";

  return (
    <div
      role="alertdialog"
      aria-label={sold ? `${shown.name} sold` : `${shown.name} unsold`}
      onClick={close}
      className="sold-overlay fixed inset-0 z-[70] grid cursor-pointer place-items-center bg-black/85 p-6 print:hidden"
    >
      <div className="sold-stamp grid max-w-3xl justify-items-center gap-4 text-center">
        <p
          className="font-display text-7xl tracking-[0.2em] sm:text-9xl"
          style={sold ? { color } : { color: "#cfd5db" }}
        >
          {sold ? "SOLD!" : "UNSOLD"}
        </p>
        <PlayerPhoto id={shown.playerId} name={shown.name} version={shown.photoV} className="aspect-[4/5] w-40 border-4 border-[#f7f1e6]/80 text-5xl sm:w-56" />
        <h2 className="font-serif text-4xl text-[#f7f1e6] sm:text-6xl">{shown.name}</h2>
        {sold ? (
          <>
            <p className="font-display text-5xl text-[#f7f1e6] sm:text-7xl">{csp(shown.price)}</p>
            {shown.groupName ? (
              <p className="px-5 py-2 font-display text-2xl tracking-[0.16em] text-[#1c1412] uppercase sm:text-4xl" style={{ backgroundColor: color }}>
                {shown.groupName}
              </p>
            ) : null}
          </>
        ) : (
          <p className="font-serif text-2xl text-[#f7f1e6]/85 sm:text-3xl">No group took {shown.name.split(" ")[0]} at {csp(shown.price)}. Back to the pool.</p>
        )}
        <p className="text-sm tracking-[0.2em] text-[#f7f1e6]/70 uppercase">Tap anywhere to close</p>
        <div className="h-1.5 w-64 overflow-hidden bg-[#f7f1e6]/25" aria-hidden="true">
          <div className="h-full origin-left bg-[#f7f1e6]" style={{ animation: `alert-timer ${SHOW_SECONDS}s linear forwards` }} />
        </div>
      </div>
    </div>
  );
}
