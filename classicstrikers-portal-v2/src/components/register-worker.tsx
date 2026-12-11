"use client";

import { useEffect } from "react";

export function RegisterWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && window.location.pathname !== "/desk") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return null;
}
