export function Bar({ value, max, className }: { value: number; max: number; className?: string }) {
  const width = max > 0 ? Math.max(value > 0 ? 3 : 0, Math.round((value / max) * 100)) : 0;
  return (
    <div className={`h-2 w-full bg-muted ${className ?? ""}`} role="presentation">
      <div className="h-full bg-primary" style={{ width: `${width}%` }} />
    </div>
  );
}

export function Bars({ title, items }: { title: string; items: { label: string; value: number }[] }) {
  const max = Math.max(...items.map((item) => item.value), 0);
  if (max === 0) return null;
  return (
    <figure className="grid gap-2">
      <figcaption className="text-xs tracking-[0.14em] text-muted-foreground uppercase">{title}</figcaption>
      <ul className="grid gap-1.5">
        {items.map((item, index) => (
          <li key={index} className="grid grid-cols-[6rem_1fr_2.5rem] items-center gap-3 text-sm">
            <span className="truncate text-muted-foreground">{item.label}</span>
            <Bar value={item.value} max={max} />
            <span className="text-right font-display tabular-nums">{item.value}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
