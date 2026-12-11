"use client";

import { useEffect } from "react";

export function KeepAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    async function acquire() {
      try {
        const next = await navigator.wakeLock?.request("screen");
        if (!next) return;
        if (stopped) void next.release().catch(() => {});
        else lock = next;
      } catch {
        lock = null;
      }
    }
    function onVisible() {
      if (document.visibilityState === "visible") void acquire();
    }
    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => {});
    };
  }, []);
  return null;
}
