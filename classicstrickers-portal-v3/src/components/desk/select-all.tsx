"use client";

export function SelectAll({ form }: { form: string }) {
  function toggle(checked: boolean) {
    for (const box of document.querySelectorAll<HTMLInputElement>(`input[type="checkbox"][name="ids"][form="${form}"]`)) {
      box.checked = checked;
    }
  }
  return (
    <span className="flex gap-2">
      <button type="button" onClick={() => toggle(true)} className="h-10 border border-foreground/25 bg-card px-3 text-sm hover:bg-muted">
        Tick all on this page
      </button>
      <button type="button" onClick={() => toggle(false)} className="h-10 border border-foreground/25 bg-card px-3 text-sm hover:bg-muted">
        Clear ticks
      </button>
    </span>
  );
}
