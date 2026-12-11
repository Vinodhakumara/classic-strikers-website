import Link from "next/link";
import { cn } from "cn";

export function Frame({ children, className, ...rest }: { children: React.ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>
      {children}
    </div>
  );
}

const tones = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  ink: "bg-foreground text-background hover:bg-foreground/85",
  ghost: "border border-foreground/25 bg-card text-foreground hover:bg-muted",
  light: "bg-[#f7f1e6] text-(--hero-a) hover:bg-white",
  outlineLight: "border border-[#f7f1e6]/50 text-[#f7f1e6] hover:bg-[#f7f1e6]/10",
};

export function ClubLink({
  href,
  children,
  tone = "primary",
  className,
}: {
  href: string;
  children: React.ReactNode;
  tone?: keyof typeof tones;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex h-11 items-center px-5 text-sm font-semibold tracking-wide", tones[tone], className)}
    >
      {children}
    </Link>
  );
}

export function PageHero({ eyebrow, title, lede }: { eyebrow: string; title: string; lede?: string }) {
  return (
    <section className="hero-surface">
      <Frame className="py-10 sm:py-14">
        <p className="text-xs tracking-[0.28em] text-(--hero-accent) uppercase">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl font-serif text-4xl leading-tight sm:text-5xl">{title}</h1>
        {lede ? <p className="mt-4 max-w-2xl font-serif text-xl leading-snug text-[#f7f1e6]/85">{lede}</p> : null}
      </Frame>
    </section>
  );
}

export function SectionTitle({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <div>
      {eyebrow ? <p className="text-xs tracking-[0.24em] text-primary uppercase">{eyebrow}</p> : null}
      <h2 className="mt-1 font-serif text-3xl sm:text-4xl">{title}</h2>
      <div className="paper-rule mt-3 h-2 w-40" />
    </div>
  );
}

export function Opening({ label }: { label: string }) {
  return (
    <Frame className="py-12" aria-busy="true">
      <p className="text-xs tracking-[0.22em] text-primary uppercase">Classic Strikers</p>
      <h1 className="mt-2 font-serif text-3xl">{label}</h1>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4" role="status" aria-label="Loading">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="grid gap-2">
            <div className="skeleton aspect-[4/5] w-full" />
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-3 w-1/2" />
          </div>
        ))}
      </div>
    </Frame>
  );
}
