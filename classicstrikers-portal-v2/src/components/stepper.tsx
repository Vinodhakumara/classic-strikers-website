"use client";

import { Check } from "lucide-react";
import { Children, useRef, useState } from "react";
import { cn } from "cn";
import { SubmitError, useRegisterForm } from "@/components/register-form";
import { Button } from "@/components/ui/button";

export function Stepper({ labels, children, submit }: { labels: string[]; children: React.ReactNode; submit: React.ReactNode }) {
  const steps = Children.toArray(children);
  const [index, setIndex] = useState(0);
  const { jump } = useRegisterForm();
  const [seenJump, setSeenJump] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const last = index === steps.length - 1;
  if (jump && jump.id !== seenJump) {
    setSeenJump(jump.id);
    setIndex(Math.min(jump.step, steps.length - 1));
  }

  function valid(): boolean {
    const fields = root.current?.querySelectorAll<HTMLInputElement>(
      `[data-step="${index}"] input, [data-step="${index}"] select, [data-step="${index}"] textarea`,
    );
    for (const field of fields ?? []) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }
    return true;
  }

  function go(next: number) {
    setIndex(next);
    root.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (event.key === "Enter" && !last && target.tagName === "INPUT" && (target as HTMLInputElement).type !== "submit") {
      event.preventDefault();
      if (valid()) go(index + 1);
    }
  }

  return (
    <div ref={root} className="grid min-w-0 scroll-mt-4 grid-cols-1 gap-6" onKeyDown={onKeyDown}>
      <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label="Registration steps">
        {labels.map((label, position) => (
          <li key={label} aria-current={position === index ? "step" : undefined} className="grid gap-1.5">
            <span className={cn("h-1.5", position <= index ? "bg-primary" : "bg-muted")} />
            <span className={cn("flex items-center gap-1 text-xs tracking-[0.08em] uppercase sm:text-sm", position === index ? "font-semibold" : "text-muted-foreground")}>
              {position < index ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <span className="font-display">{position + 1}</span>}
              <span className="max-sm:sr-only">{label}</span>
              {position === index ? <span className="sm:hidden">{label}</span> : null}
            </span>
          </li>
        ))}
      </ol>
      <SubmitError />
      {steps.map((step, position) => (
        <div key={position} data-step={position} hidden={position !== index} className="min-w-0">
          {step}
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {index > 0 ? (
          <Button type="button" variant="outline" className="h-12 bg-card px-6" onClick={() => go(index - 1)}>
            Back
          </Button>
        ) : (
          <span />
        )}
        {last ? (
          <span key="submit">{submit}</span>
        ) : (
          <Button
            key="next"
            type="button"
            className="h-12 px-8 text-base"
            onClick={() => {
              if (valid()) go(index + 1);
            }}
          >
            Next: {labels[index + 1]}
          </Button>
        )}
      </div>
    </div>
  );
}
