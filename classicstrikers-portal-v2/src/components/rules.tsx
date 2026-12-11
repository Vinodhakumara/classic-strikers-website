import { Linkified } from "@/components/linkified";

export function RuleList({ text }: { text: string }) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <ol className="grid gap-3">
      {lines.map((line, index) => (
        <li key={index} className="grid grid-cols-[2.25rem_1fr] items-start gap-3">
          <span className="mt-0.5 flex size-8 items-center justify-center rounded-full bg-primary/10 font-display text-sm text-primary">
            {index + 1}
          </span>
          <span className="font-serif text-lg leading-snug">
            <Linkified text={line} />
          </span>
        </li>
      ))}
    </ol>
  );
}
