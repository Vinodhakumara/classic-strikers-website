import Image from "next/image";
import { cn } from "cn";

export function Logo({
  tone = "auto",
  className,
  priority = false,
}: {
  tone?: "dark" | "light" | "auto";
  className?: string;
  priority?: boolean;
}) {
  const image = (variant: "dark" | "light", extra?: string) => (
    <Image
      src={variant === "dark" ? "/brand/logo-dark.png" : "/brand/logo-light.png"}
      alt="Classic Strikers crest"
      width={768}
      height={1105}
      priority={priority}
      className={cn("h-auto w-auto", className, extra)}
    />
  );
  if (tone === "auto") {
    return (
      <>
        {image("dark", "dark:hidden")}
        {image("light", "hidden dark:block")}
      </>
    );
  }
  return image(tone);
}
