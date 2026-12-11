"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function ViewBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.startsWith("/desk") || pathname.startsWith("/board")) return;
    navigator.sendBeacon?.("/api/hit", pathname);
  }, [pathname]);
  return null;
}
