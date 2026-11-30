"use client";

import { Check, Copy, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const button =
  "inline-flex h-10 items-center gap-2 border border-foreground/25 bg-card px-4 text-sm font-medium hover:bg-muted";

function absolute(path: string): string {
  return new URL(path, window.location.origin).toString();
}

const noopSubscribe = () => () => {};

export function FullLink({ path }: { path: string }) {
  const origin = useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");
  const href = `${origin}${path}`;
  return (
    <a href={href} className="underline underline-offset-4">
      {href}
    </a>
  );
}

export function CopyLink({ path, label = "Copy link" }: { path: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={button}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(absolute(path));
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          window.prompt("Copy this link", absolute(path));
        }
      }}
    >
      {done ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
      {done ? "Copied" : label}
    </button>
  );
}

export function WhatsAppShare({ path, text, label = "Share on WhatsApp" }: { path: string; text: string; label?: string }) {
  return (
    <button
      type="button"
      className={button}
      onClick={() => {
        const url = `https://wa.me/?text=${encodeURIComponent(`${text} ${absolute(path)}`)}`;
        window.open(url, "_blank", "noopener,noreferrer");
      }}
    >
      <Share2 className="size-4" aria-hidden="true" />
      {label}
    </button>
  );
}
