"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function SocialRow({ children, label }: { children: ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const move = (direction: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: direction * Math.max(el.clientWidth * 0.8, 240), behavior: "smooth" });
  };
  const drag = useRef({ active: false, moved: false, startX: 0, startLeft: 0, id: 0 });
  const [dragging, setDragging] = useState(false);

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || !track.current) return;
    drag.current = { active: true, moved: false, startX: event.clientX, startLeft: track.current.scrollLeft, id: event.pointerId };
  };
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const el = track.current;
    if (!state.active || !el) return;
    const delta = event.clientX - state.startX;
    if (!state.moved && Math.abs(delta) > 6) {
      state.moved = true;
      el.setPointerCapture(state.id);
      setDragging(true);
    }
    if (state.moved) el.scrollLeft = state.startLeft - delta;
  };
  const up = () => {
    if (!drag.current.active) return;
    drag.current.active = false;
    setDragging(false);
    const el = track.current;
    if (drag.current.moved && el) {
      const card = el.firstElementChild instanceof HTMLElement ? el.firstElementChild.offsetWidth + 16 : el.clientWidth;
      el.scrollTo({ left: Math.min(Math.round(el.scrollLeft / card) * card, el.scrollWidth - el.clientWidth), behavior: "smooth" });
    }
  };

  return (
    <div className="relative mt-6">
      <div
        ref={track}
        role="region"
        aria-label={label}
        tabIndex={0}
        onPointerDown={down}
        onPointerMove={moveDrag}
        onPointerUp={up}
        onPointerCancel={up}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (drag.current.moved) {
            event.preventDefault();
            event.stopPropagation();
            drag.current.moved = false;
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}
        className={`flex items-stretch gap-4 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden select-none ${dragging ? "cursor-grabbing [&_button]:cursor-grabbing [&_img]:cursor-grabbing" : "cursor-grab snap-x snap-mandatory scroll-smooth [&_button]:cursor-grab [&_img]:cursor-grab"}`}
      >
        {children}
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <button type="button" onClick={() => move(-1)} aria-label="Scroll left" className="grid size-11 place-items-center border border-foreground/25 bg-card">
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => move(1)} aria-label="Scroll right" className="grid size-11 place-items-center border border-foreground/25 bg-card">
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
