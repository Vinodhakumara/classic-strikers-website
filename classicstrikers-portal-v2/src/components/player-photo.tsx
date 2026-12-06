import { cn } from "@/lib/utils";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function PlayerPhoto({
  id,
  name,
  version,
  className,
}: {
  id: string;
  name: string;
  version: number | null;
  className?: string;
}) {
  if (version == null) {
    return (
      <div
        role="img"
        aria-label={`${name}, no photo`}
        className={cn("grid place-items-center bg-primary/10 font-display text-3xl text-primary", className)}
      >
        {initials(name)}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/photo/${id}?v=${version}`}
      alt={name}
      width={480}
      height={600}
      loading="lazy"
      className={cn("object-cover", className)}
    />
  );
}
