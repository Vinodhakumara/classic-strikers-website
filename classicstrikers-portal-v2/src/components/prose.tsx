import { Linkified } from "@/components/linkified";

export function Prose({ text, className }: { text: string; className?: string }) {
  const parts = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  return (
    <div className={className ?? "space-y-4 font-serif text-lg leading-relaxed"}>
      {parts.map((part, partIndex) => (
        <p key={partIndex}>
          {part.split("\n").map((line, index) => (
            <span key={`${partIndex}-${index}`}>
              {index > 0 ? <br /> : null}
              <Linkified text={line} />
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

export function StepList({ text }: { text: string }) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <ol className="grid gap-4">
      {lines.map((line, index) => (
        <li key={index} className="grid grid-cols-[2rem_1fr] gap-3">
          <span className="font-display text-2xl leading-none text-primary">{index + 1}</span>
          <span className="font-serif text-lg leading-snug">
            <Linkified text={line} />
          </span>
        </li>
      ))}
    </ol>
  );
}
