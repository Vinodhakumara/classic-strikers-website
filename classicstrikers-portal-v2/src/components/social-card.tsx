"use client";

import { useState } from "react";
import { Clapperboard, ExternalLink, ImageIcon, Play } from "lucide-react";

export function SocialCard({ id, kind, code, caption, hasVideo = false }: { id: string; kind: "reel" | "post"; code: string; caption: string; hasVideo?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const path = kind === "reel" ? "reel" : "p";
  const open = `https://www.instagram.com/${path}/${code}/`;
  const leaves = kind === "reel" && !hasVideo;
  return (
    <article className="grid h-full w-full grid-rows-[auto_1fr] border border-foreground/15 bg-card">
      {playing && hasVideo && failed ? (
        <div className="grid h-[32rem] w-full place-content-center gap-3 bg-muted p-6 text-center">
          <p className="text-sm">This video could not be played in your browser.</p>
          <a href={open} target="_blank" rel="noopener noreferrer" className="mx-auto inline-flex items-center gap-2 bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
            Watch on Instagram <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>
      ) : playing && hasVideo ? (
        <video onError={() => setFailed(true)} src={`/api/social/${id}/video`} poster={`/api/social/${id}`} controls autoPlay playsInline preload="metadata" className="h-[32rem] w-full bg-black object-contain" aria-label={caption || "Video"} />
      ) : playing ? (
        <iframe
          src={`${open}embed/`}
          title={caption || "Instagram"}
          className="h-[32rem] w-full border-0 bg-muted"
          loading="lazy"
          allow="encrypted-media; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button
          type="button"
          onClick={() => (leaves ? window.open(open, "_blank", "noopener,noreferrer") : setPlaying(true))} className="group relative block h-[32rem] w-full overflow-hidden bg-muted text-left" aria-label={`${leaves ? "Watch on Instagram" : "Play"}${caption ? `: ${caption}` : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/social/${id}`} alt="" loading="lazy" className="size-full object-cover" />
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-black/65 px-2 py-1 text-xs font-medium text-white">
            {kind === "reel" ? <Clapperboard className="size-3.5" aria-hidden="true" /> : <ImageIcon className="size-3.5" aria-hidden="true" />}
            {kind === "reel" ? "Reel" : "Post"}
          </span>
          <span className="absolute inset-0 grid place-items-center bg-black/10 transition-colors group-hover:bg-black/25">
            {leaves ? (
              <span className="inline-flex items-center gap-2 bg-white/95 px-4 py-2.5 text-sm font-semibold text-black shadow-lg">
                Watch on Instagram <ExternalLink className="size-4" aria-hidden="true" />
              </span>
            ) : (
              <span className="grid size-14 place-items-center rounded-full bg-white/90 text-black shadow-lg">
                <Play className="size-6 translate-x-0.5" aria-hidden="true" />
              </span>
            )}
          </span>
        </button>
      )}
      <div className="grid gap-2 p-3">
        {caption ? <p className="text-sm leading-snug">{caption}</p> : null}
        <a href={open} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 w-fit items-center gap-1.5 text-sm underline underline-offset-4">
          Open on Instagram <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
