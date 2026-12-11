"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

const hiddenOn = ["/register", "/desk", "/board", "/me"];
const noopSubscribe = () => () => {};

export function StickyCta() {
  const pathname = usePathname();
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [away, setAway] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      if (Math.abs(now - last) < 12) return;
      setAway(now > last && now > 240);
      last = now;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!hydrated) return null;
  if (hiddenOn.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;
  return (
    <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-foreground/20 bg-card/95 p-2 backdrop-blur transition-transform duration-200 md:hidden ${away ? "translate-y-full" : ""}`}>
      <Link href="/register" className="flex h-11 items-center justify-center bg-primary text-base font-semibold tracking-wide text-primary-foreground">
        Register as a player
      </Link>
    </div>
  );
}
