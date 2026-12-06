import { mediaSrc } from "@/lib/media-url";

export function TeamLogo({ id, name, className = "size-10" }: { id: string | null; name: string; className?: string }) {
  if (!id) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={mediaSrc(id)} alt={`${name} logo`} className={`${className} shrink-0 rounded-sm bg-[#f7f1e6]/90 object-contain p-0.5`} />
  );
}
