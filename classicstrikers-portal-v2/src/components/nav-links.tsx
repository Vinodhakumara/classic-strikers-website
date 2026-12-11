"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { ThemeToggle } from "@/components/theme-toggle";

export type NavItem = { href: string; label: string };
export type NavGroup = { label: string; href?: string; items?: NavItem[] };

const noopSubscribe = () => () => {};

function isCurrent(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ groups, registerOpen }: { groups: NavGroup[]; registerOpen: boolean }) {
  const livePath = usePathname();
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const pathname = hydrated ? livePath : "";
  const [open, setOpen] = useState(false);
  const [dropdown, setDropdown] = useState<string | null>(null);
  const [lastPath, setLastPath] = useState(livePath);
  const root = useRef<HTMLDivElement>(null);
  if (lastPath !== livePath) {
    setLastPath(livePath);
    setOpen(false);
    setDropdown(null);
  }

  useEffect(() => {
    function onPointer(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) setDropdown(null);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDropdown(null);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={root} className="contents">
      <div className="flex items-center gap-2 md:order-last">
        {registerOpen ? (
          <Link
            href="/register"
            className="hidden h-10 items-center bg-primary px-4 text-sm font-semibold tracking-wide text-primary-foreground hover:bg-primary/90 md:inline-flex"
          >
            Register
          </Link>
        ) : null}
        <ThemeToggle />
        <button
          type="button"
          className="flex h-11 items-center gap-2 border border-foreground/25 bg-card px-3 text-sm font-medium md:hidden"
          aria-expanded={open}
          aria-controls="club-menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          Menu
        </button>
      </div>
      <nav
        id="club-menu"
        aria-label="Club"
        className={cn(
          "order-last basis-full flex-col gap-1 border-t border-foreground/15 pt-3 md:order-none md:flex md:basis-auto md:flex-row md:items-center md:gap-x-6 md:border-0 md:pt-0",
          open ? "flex" : "hidden",
        )}
      >
        {groups.map((group) => {
          const current = group.href ? isCurrent(pathname, group.href) : (group.items ?? []).some((item) => isCurrent(pathname, item.href));
          const base = cn(
            "flex min-h-11 items-center text-base tracking-wide md:min-h-0 md:py-0 md:text-sm",
            current ? "text-primary underline decoration-2 underline-offset-8" : "hover:text-primary",
          );
          if (!group.items) {
            return (
              <Link key={group.label} href={group.href ?? "/"} aria-current={current ? "page" : undefined} className={base}>
                {group.label}
              </Link>
            );
          }
          const expanded = dropdown === group.label;
          return (
            <div key={group.label} className="relative">
              <button
                type="button"
                className={cn(base, "hidden items-center gap-1 md:inline-flex")}
                aria-expanded={expanded}
                aria-haspopup="true"
                onClick={() => setDropdown(expanded ? null : group.label)}
              >
                {group.label}
                <ChevronDown className={cn("size-4 transition-transform", expanded && "rotate-180")} aria-hidden="true" />
              </button>
              <p className="pt-2 text-xs tracking-[0.2em] text-muted-foreground uppercase md:hidden">{group.label}</p>
              <ul
                className={cn(
                  "grid gap-1 md:absolute md:top-full md:left-0 md:z-50 md:mt-3 md:min-w-52 md:border md:border-foreground/20 md:bg-card md:p-2 md:shadow-lg",
                  expanded ? "md:grid" : "md:hidden",
                )}
              >
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center pl-3 text-base md:min-h-0 md:px-3 md:py-2 md:text-sm md:hover:bg-muted",
                        isCurrent(pathname, item.href) ? "text-primary" : "hover:text-primary",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        <div className="mt-2 grid gap-2 border-t border-foreground/15 pt-3 md:hidden">
          {registerOpen ? (
            <Link
              href="/register"
              className="flex h-12 items-center justify-center bg-primary text-base font-semibold tracking-wide text-primary-foreground"
            >
              Register as a player
            </Link>
          ) : null}
          <Link href="/desk" className="flex min-h-11 items-center text-base text-muted-foreground">
            Organiser login
          </Link>
        </div>
      </nav>
    </div>
  );
}

export function NavStatic({ items }: { items: NavItem[] }) {
  return (
    <nav className="order-last flex basis-full flex-wrap gap-x-4 gap-y-2 md:order-none md:basis-auto" aria-label="Club">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className="text-sm tracking-wide">
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
