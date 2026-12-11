"use client";

import { useState } from "react";
import { Clapperboard } from "lucide-react";

export function ProfileEmbed({ handle }: { handle: string }) {
  const [shown, setShown] = useState(false);
  if (!shown) {
    return (
      <div className="grid gap-3 border border-foreground/15 bg-card p-4">
        <h2 className="font-serif text-2xl">Our whole Instagram feed</h2>
        <p className="text-sm text-muted-foreground">Shows the latest posts and reels straight from @{handle}, with no need to add them one by one. Nothing loads from Instagram until you tap.</p>
        <button type="button" onClick={() => setShown(true)} className="inline-flex min-h-11 w-fit items-center gap-2 bg-primary px-4 text-sm font-semibold text-primary-foreground">
          <Clapperboard className="size-4" aria-hidden="true" /> Show the live feed
        </button>
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      <iframe
        src={`https://www.instagram.com/${handle}/embed/`}
        title={`@${handle} on Instagram`}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="encrypted-media; fullscreen"
        className="h-[44rem] w-full border border-foreground/15 bg-card"
      />
      <p className="text-sm text-muted-foreground">
        Feed not showing? Instagram sometimes blocks it.{" "}
        <a href={`https://www.instagram.com/${handle}/`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          Open @{handle} on Instagram
        </a>
      </p>
    </div>
  );
}
