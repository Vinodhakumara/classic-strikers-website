"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Print squad sheet" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-11 items-center gap-2 border border-foreground/25 bg-card px-4 text-sm font-medium hover:bg-muted print:hidden"
    >
      <Printer className="size-4" aria-hidden="true" />
      {label}
    </button>
  );
}
