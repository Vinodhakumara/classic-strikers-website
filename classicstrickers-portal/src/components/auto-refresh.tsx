"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function AutoRefresh({ seconds = 4, idleSeconds = 0 }: { seconds?: number; idleSeconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    let lastTouch = 0;
    const touch = () => {
      lastTouch = Date.now();
    };
    const events = ["pointerdown", "keydown", "focusin", "change", "touchstart"] as const;
    for (const name of events) document.addEventListener(name, touch, true);
    const timer = setInterval(() => {
      const active = document.activeElement;
      const editing = active instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName);
      const busy = Date.now() - lastTouch < idleSeconds * 1000;
      if (document.visibilityState === "visible" && !editing && !busy) router.refresh();
    }, seconds * 1000);
    return () => {
      clearInterval(timer);
      for (const name of events) document.removeEventListener(name, touch, true);
    };
  }, [router, seconds, idleSeconds]);
  return null;
}
