"use client";

export function PrintButton({ label = "Print or save as PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="no-print inline-flex h-10 items-center border border-foreground/25 bg-card px-4 text-sm font-medium hover:bg-muted">
      {label}
    </button>
  );
}
