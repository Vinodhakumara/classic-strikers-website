import { mediaSrc } from "@/lib/media-url";
import { Logo } from "@/components/logo";
import { getTheme } from "@/lib/data";

export async function ThemedLogo({ tone, className, priority }: { tone?: "dark" | "light" | "auto"; className?: string; priority?: boolean }) {
  const theme = await getTheme();
  if (!theme.logoImageId) return <Logo tone={tone} className={className} priority={priority} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={mediaSrc(theme.logoImageId)} alt="Tournament logo" className={className} />
  );
}
