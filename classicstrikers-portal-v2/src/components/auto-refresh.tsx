"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const WATCH_FALLBACK_MS = 30000;

type Props = { seconds?: number; idleSeconds?: number; watchAuction?: boolean };

export function AutoRefresh({ seconds = 4, idleSeconds = 0, watchAuction = false }: Props) {
  const router = useRouter();
  useEffect(() => {
    let lastTouch = 0;
    let lastRefresh = Date.now();
    let seen: string | null = null;
    let waiting = false;
    const touch = () => {
      lastTouch = Date.now();
    };
    const events = ["pointerdown", "keydown", "focusin", "change", "touchstart"] as const;
    for (const name of events) document.addEventListener(name, touch, true);

    const refresh = () => {
      lastRefresh = Date.now();
      router.refresh();
    };
    const canRefresh = () => {
      const active = document.activeElement;
      const editing = active instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName);
      const busy = Date.now() - lastTouch < idleSeconds * 1000;
      return document.visibilityState === "visible" && !editing && !busy;
    };

    const tick = async () => {
      if (!watchAuction) {
        if (canRefresh()) refresh();
        return;
      }
      if (waiting || document.visibilityState !== "visible") return;
      waiting = true;
      try {
        const response = await fetch("/api/auction/live", { cache: "no-store" });
        if (!response.ok) return;
        const { v } = (await response.json()) as { v: string };
        const changed = seen !== null && v !== seen;
        const stale = Date.now() - lastRefresh > WATCH_FALLBACK_MS;
        if (seen === null) seen = v;
        else if ((changed || stale) && canRefresh()) {
          seen = v;
          refresh();
        }
      } catch {
        // the next tick tries again
      } finally {
        waiting = false;
      }
    };

    const timer = setInterval(tick, seconds * 1000);
    return () => {
      clearInterval(timer);
      for (const name of events) document.removeEventListener(name, touch, true);
    };
  }, [router, seconds, idleSeconds, watchAuction]);
  return null;
}
