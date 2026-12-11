"use client";

import { useEffect, useState, type ReactNode } from "react";

const KEY = "desk-place";

export function KeepPlace() {
  useEffect(() => {
    const tab = () => new URLSearchParams(window.location.search).get("tab") ?? "season";
    const remember = () => sessionStorage.setItem(KEY, JSON.stringify({ y: window.scrollY, at: Date.now(), tab: tab() }));
    document.addEventListener("submit", remember, true);

    let saved: { y: number; at: number; tab: string } | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    } catch {
      saved = null;
    }
    sessionStorage.removeItem(KEY);
    let frame = 0;
    if (saved && saved.y > 0 && Date.now() - saved.at < 15000 && saved.tab === tab()) {
      const target = saved.y;
      let tries = 0;
      const restore = () => {
        window.scrollTo(0, target);
        tries += 1;
        if (Math.abs(window.scrollY - target) > 4 && tries < 40) frame = requestAnimationFrame(restore);
      };
      restore();
    }
    return () => {
      document.removeEventListener("submit", remember, true);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}

export function StickyNotice({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShown(false), 6000);
    return () => clearTimeout(timer);
  }, []);
  if (!shown) return null;
  return (
    <div className="fixed inset-x-3 top-3 z-50 mx-auto max-w-2xl cursor-pointer bg-background shadow-xl" onClick={() => setShown(false)} title="Click to dismiss">
      {children}
    </div>
  );
}
