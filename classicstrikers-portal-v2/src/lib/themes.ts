export type ThemeId = "classic" | "mahabharat" | "ramayana" | "history" | "panchparva";

export type ThemeAssets = { logo: string; team1: string; team2: string; names: [string, string]; shorts: [string, string] };

type Mode = { bg: string; fg: string; card: string; primary: string; onPrimary: string; muted: string; mutedFg: string; border: string };
type Hero = { a: string; b: string; c: string; glowA: string; glowB: string; accent: string };

export type ThemePreset = {
  id: ThemeId;
  name: string;
  about: string;
  tagline: string;
  swatch: [string, string, string];
  light: Mode | null;
  dark: Mode | null;
  hero: Hero | null;
  assets?: ThemeAssets;
};

export const THEMES: ThemePreset[] = [
  {
    id: "classic",
    name: "Classic Strikers",
    about: "The club's own maroon and cream.",
    tagline: "One club. Two groups. Most wins takes the tournament.",
    swatch: ["#6e1b2a", "#f4efe6", "#2a0e13"],
    light: null,
    dark: null,
    hero: null,
  },
  {
    id: "mahabharat",
    name: "Mahabharat",
    about: "Crimson and gold, for the war of Kurukshetra.",
    tagline: "Two armies. One field. Dharma decides the day.",
    swatch: ["#8b1a1a", "#e0a43a", "#2b0a0a"],
    light: { bg: "#f6eddc", fg: "#24140f", card: "#fcf7ea", primary: "#8b1a1a", onPrimary: "#fbf1dc", muted: "#efe0c4", mutedFg: "#5e4a3a", border: "#dcc8a4" },
    dark: { bg: "#170c0a", fg: "#f3e6cf", card: "#231311", primary: "#e0a43a", onPrimary: "#1f1204", muted: "#301c18", mutedFg: "#bfa994", border: "#4a2d26" },
    hero: { a: "#2b0a0a", b: "#4a0f10", c: "#170606", glowA: "rgba(212, 148, 40, 0.4)", glowB: "rgba(139, 26, 26, 0.5)", accent: "#f0c46b" },
  },
  {
    id: "ramayana",
    name: "Ramayana",
    about: "Forest green and saffron, for the road through Dandaka.",
    tagline: "Honour the word. Cross the sea. Bring the win home.",
    swatch: ["#1f5a3a", "#f0a63c", "#0f2a1c"],
    light: { bg: "#eef0e2", fg: "#14201a", card: "#f8f9ef", primary: "#1f5a3a", onPrimary: "#f1f6e8", muted: "#e1e7cd", mutedFg: "#47553f", border: "#c9d2ae" },
    dark: { bg: "#0d1612", fg: "#e9efdf", card: "#15211b", primary: "#f0a63c", onPrimary: "#1a1004", muted: "#1f2f26", mutedFg: "#a9b8a3", border: "#2c4236" },
    hero: { a: "#0f2a1c", b: "#174330", c: "#08150e", glowA: "rgba(240, 166, 60, 0.35)", glowB: "rgba(31, 90, 58, 0.55)", accent: "#f5c97a" },
  },
  {
    id: "history",
    name: "History",
    about: "Antique navy and bronze, for battles and empires of the past.",
    tagline: "Old rivalries. New legends. Write your name in the record.",
    swatch: ["#1f3a5f", "#c89b5c", "#0f1c33"],
    light: { bg: "#f1ede4", fg: "#1a1f2a", card: "#faf7f0", primary: "#1f3a5f", onPrimary: "#f3efe6", muted: "#e5dfd0", mutedFg: "#4e5260", border: "#d3cab5" },
    dark: { bg: "#0e131b", fg: "#ece6d8", card: "#161d28", primary: "#c89b5c", onPrimary: "#1a1208", muted: "#212b3a", mutedFg: "#a7adb8", border: "#2f3b4e" },
    hero: { a: "#0f1c33", b: "#1b2f52", c: "#070d18", glowA: "rgba(200, 155, 92, 0.35)", glowB: "rgba(31, 58, 95, 0.6)", accent: "#e3c595" },
  },
  {
    id: "panchparva",
    name: "Panch-Parva Trophy",
    about: "Fire against water: Agneyastra Strikers and Varunastra Warriors, with their own logos.",
    tagline: "Fire meets water. Agneyastra Strikers vs Varunastra Warriors for the Panch-Parva Trophy.",
    swatch: ["#0f4c5c", "#e8731a", "#d9ad4a"],
    light: { bg: "#f3efe6", fg: "#14161c", card: "#faf7f0", primary: "#0f4c5c", onPrimary: "#f3efe6", muted: "#e6e0d0", mutedFg: "#4d5159", border: "#d3cab5" },
    dark: { bg: "#0a1016", fg: "#ece6d6", card: "#121a23", primary: "#d9ad4a", onPrimary: "#1a1204", muted: "#1b2631", mutedFg: "#a9b0b8", border: "#2a3846" },
    hero: { a: "#0a1016", b: "#13202c", c: "#05080c", glowA: "rgba(232, 115, 26, 0.38)", glowB: "rgba(31, 163, 181, 0.45)", accent: "#e8c36a" },
    assets: {
      logo: "/themes/panch-parva/logo.png",
      team1: "/themes/panch-parva/team1.webp",
      team2: "/themes/panch-parva/team2.webp",
      names: ["Agneyastra Strikers", "Varunastra Warriors"],
      shorts: ["AGN", "VAR"],
    },
  },
];

export function themeById(id: string): ThemePreset {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

export function hexOk(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export function contrastOk(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const linear = (value: number) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  return (0.94 + 0.05) / (luminance + 0.05) >= 4.5;
}

function readable(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const linear = (value: number) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  return luminance > 0.4 ? "#1c1412" : "#fbf6ec";
}

function modeCss(mode: Mode): string {
  return [
    `--background:${mode.bg}`, `--foreground:${mode.fg}`, `--card:${mode.card}`, `--card-foreground:${mode.fg}`,
    `--popover:${mode.card}`, `--popover-foreground:${mode.fg}`, `--primary:${mode.primary}`, `--primary-foreground:${mode.onPrimary}`,
    `--secondary:${mode.muted}`, `--secondary-foreground:${mode.fg}`, `--muted:${mode.muted}`, `--muted-foreground:${mode.mutedFg}`,
    `--accent:${mode.muted}`, `--accent-foreground:${mode.fg}`, `--border:${mode.border}`, `--input:${mode.border}`, `--ring:${mode.primary}`,
    `--sidebar:${mode.card}`, `--sidebar-foreground:${mode.fg}`, `--sidebar-primary:${mode.primary}`, `--sidebar-primary-foreground:${mode.onPrimary}`,
    `--sidebar-accent:${mode.muted}`, `--sidebar-accent-foreground:${mode.fg}`, `--sidebar-border:${mode.border}`, `--sidebar-ring:${mode.primary}`,
  ].join(";");
}

function heroCss(hero: Hero): string {
  return `--hero-a:${hero.a};--hero-b:${hero.b};--hero-c:${hero.c};--hero-glow-a:${hero.glowA};--hero-glow-b:${hero.glowB};--hero-accent:${hero.accent}`;
}

export function themeCss(id: string, custom: string): string {
  const preset = themeById(id);
  const parts: string[] = [];
  if (preset.light) parts.push(`:root{${modeCss(preset.light)};${heroCss(preset.hero!)}}`);
  if (preset.dark) parts.push(`.dark{${modeCss(preset.dark)}}`);
  if (hexOk(custom)) {
    const dark = `color-mix(in srgb, ${custom} 55%, white)`;
    parts.push(
      `:root{--primary:${custom};--primary-foreground:${readable(custom)};--ring:${custom};--sidebar-primary:${custom};--sidebar-ring:${custom};` +
        `--hero-a:color-mix(in srgb, ${custom} 28%, #0b0707);--hero-b:color-mix(in srgb, ${custom} 42%, #0b0707);--hero-c:color-mix(in srgb, ${custom} 14%, #050303);` +
        `--hero-glow-a:color-mix(in srgb, ${custom} 70%, transparent);--hero-glow-b:color-mix(in srgb, ${custom} 55%, transparent);--hero-accent:color-mix(in srgb, ${custom} 35%, white)}` +
        `.dark{--primary:${dark};--primary-foreground:#150c0e;--ring:${dark};--sidebar-primary:${dark};--sidebar-ring:${dark}}`,
    );
  }
  return parts.join("\n");
}
