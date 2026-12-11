export const ROLES = ["Batter", "All-rounder", "Bowler"] as const;
export const BATTING = ["Right-hand", "Left-hand"] as const;
export const BATTING_ORDER = [
  "Opener",
  "Top order (1-3)",
  "Middle order (4-6)",
  "Lower order / finisher",
  "Anywhere the team needs",
] as const;
export const BOWLING = [
  "Right-arm fast",
  "Right-arm medium",
  "Right-arm off spin",
  "Left-arm fast",
  "Left-arm orthodox",
  "Left-arm wrist spin",
  "Do not bowl",
] as const;

export const BLOCK_SLOTS = [
  "about",
  "steps",
  "rules",
  "match_rules",
  "conduct",
  "register_note",
  "auction_note",
  "kit",
  "footer",
] as const;

export const BLOCK_LABELS: Record<(typeof BLOCK_SLOTS)[number], string> = {
  about: "About the club (home page)",
  steps: "How it works (one step per line)",
  rules: "Tournament format",
  match_rules: "Match rules (one rule per line)",
  conduct: "Code of conduct (one point per line)",
  register_note: "Note above the registration form",
  auction_note: "Auction page note",
  kit: "Jersey note",
  footer: "Footer note",
};

export function csp(amount: number): string {
  return `${amount.toLocaleString("en-IN")} CSP`;
}

export function whole(raw: string, min: number, max: number): number | null | undefined {
  if (raw === "") return null;
  if (!/^\d{1,9}$/.test(raw)) return undefined;
  const value = Number(raw);
  return value >= min && value <= max ? value : undefined;
}

export function decimal(raw: string, min: number, max: number): number | null | undefined {
  if (raw === "") return null;
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(raw)) return undefined;
  const value = Number(raw);
  return value >= min && value <= max ? value : undefined;
}

export function purseLeft(spent: number, maxPurse: number): number | null {
  return maxPurse > 0 ? Math.max(0, maxPurse - spent) : null;
}

export function purseLow(spent: number, maxPurse: number): boolean {
  return maxPurse > 0 && (maxPurse - spent) / maxPurse <= 0.1;
}

export function normalizeProfileUrl(raw: string): string {
  const value = raw.trim();
  if (value === "" || /^[a-z][a-z0-9+.-]*:/i.test(value)) return value;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(value) ? `https://${value}` : value;
}

export function validProfileUrl(raw: string): boolean {
  if (raw === "") return true;
  if (raw.length > 200) return false;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    return (
      url.protocol === "https:" &&
      ["cricheroes.com", "cricheroes.in", "chshare.link"].some((domain) => host === domain || host.endsWith(`.${domain}`))
    );
  } catch {
    return false;
  }
}

export function validScoreText(raw: string): boolean {
  return raw === "" || /^[0-9/*.\- ]{1,10}$/.test(raw);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDateOnly(value: string | null): string {
  if (!value) return "Date to be fixed";
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day || month < 1 || month > 12) return "Date to be fixed";
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function formatWhen(value: unknown): string {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function seriesSummary(
  left: { name: string; wins: number },
  right: { name: string; wins: number },
  draws: number,
  tiebreak?: [number, number],
): string {
  const level =
    draws === 0 ? "" : ` ${draws} ${draws === 1 ? "match finished" : "matches finished"} level.`;
  if (left.wins === 0 && right.wins === 0) {
    return `No win on the board yet.${level} The group with the most wins takes the tournament.`;
  }
  if (left.wins === right.wins) {
    const base = `The series is level at ${left.wins}–${right.wins}.${level}`;
    if (tiebreak && tiebreak[0] !== tiebreak[1]) {
      const ahead = tiebreak[0] > tiebreak[1] ? left : right;
      return `${base} ${ahead.name} is ahead on the tiebreak (runs plus 25 per wicket), ${Math.max(...tiebreak)}–${Math.min(...tiebreak)}.`;
    }
    return base;
  }
  const leader = left.wins > right.wins ? left : right;
  const other = left.wins > right.wins ? right : left;
  return `${leader.name} leads ${leader.wins}–${other.wins}.${level}`;
}

export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  const plus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return plus ? `+${digits}` : digits;
}

export function validName(input: string): boolean {
  return /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,79}$/u.test(input);
}

export function validEmail(input: string): boolean {
  if (input === "") return true;
  return input.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input);
}

export function oneOf<T extends string>(value: string, options: readonly T[]): value is T {
  return options.some((option) => option === value);
}

const RESERVED_SLUGS = new Set([
  "home",
  "tournament",
  "register",
  "auction",
  "news",
  "desk",
  "club",
  "api",
  "admin",
  "icon",
]);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export function validSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 2 && !RESERVED_SLUGS.has(slug);
}

export function idOk(id: string): boolean {
  return /^[a-zA-Z0-9-]{1,40}$/.test(id);
}

export function clip(value: string, max: number): string | null {
  if (value.length > max) return null;
  return value;
}

export function isUniqueViolation(error: unknown): boolean {
  if (typeof error === "object" && error !== null && "code" in error) {
    if ((error as { code?: string }).code === "23505") return true;
  }
  return error instanceof Error && /unique/i.test(error.message);
}

export const DEFAULT_BID_STEPS = "1000:50,5000:100,*:250";

export type StepBand = { upTo: number | null; step: number };

/** "1000:50,5000:100,*:250" means +50 up to 1000 CSP, +100 up to 5000, +250 above. */
export function parseBidSteps(raw: string): StepBand[] | null {
  const bands: StepBand[] = [];
  const parts = raw.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0 || parts.length > 6) return null;
  let last = 0;
  for (const [index, part] of parts.entries()) {
    const match = /^(\d{1,6}|\*)\s*:\s*(\d{1,5})$/.exec(part);
    if (!match) return null;
    const step = Number(match[2]);
    if (step < 1) return null;
    if (match[1] === "*") {
      if (index !== parts.length - 1) return null;
      bands.push({ upTo: null, step });
    } else {
      const upTo = Number(match[1]);
      if (upTo <= last) return null;
      last = upTo;
      bands.push({ upTo, step });
    }
  }
  if (bands[bands.length - 1].upTo !== null) bands.push({ upTo: null, step: bands[bands.length - 1].step });
  return bands;
}

export function bidStepFor(bid: number, raw: string): number {
  const bands = parseBidSteps(raw) ?? (parseBidSteps(DEFAULT_BID_STEPS) as StepBand[]);
  return (bands.find((band) => band.upTo === null || bid < band.upTo) ?? bands[bands.length - 1]).step;
}
