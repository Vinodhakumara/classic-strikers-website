import { StickyCta } from "@/components/sticky-cta";
import { getSettings } from "@/lib/data";

export async function StickyRegister() {
  const settings = await getSettings();
  if (!settings.registrationOpen) return null;
  return <StickyCta />;
}
