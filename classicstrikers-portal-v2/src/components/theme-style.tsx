import { getTheme } from "@/lib/data";
import { themeCss } from "@/lib/themes";

export async function ThemeStyle() {
  const theme = await getTheme();
  const css = themeCss(theme.id, theme.primary);
  if (!css) return null;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
