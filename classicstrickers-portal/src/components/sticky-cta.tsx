"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

const hiddenOn = ["/register", "/desk", "/board", "/me"];
const noopSubscribe = () => () => {};

export function StickyCta() {
  const pathname = usePathname();
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!hydrated) return null;
  if (hiddenOn.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-foreground/20 bg-card/95 p-3 backdrop-blur md:hidden">
      <Link
        href="/register"
        className="flex h-12 items-center justify-center bg-primary text-base font-semibold tracking-wide text-primary-foreground"
      >
        Register as a player
      </Link>
    </div>
  );
}
