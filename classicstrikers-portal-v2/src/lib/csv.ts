export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = (text.split("\n", 1)[0].match(/\t/g)?.length ?? 0) > (text.split("\n", 1)[0].match(/,/g)?.length ?? 0) ? "\t" : ",";
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell);
      cell = "";
      if (row.some((value) => value.trim() !== "")) rows.push(row);
      row = [];
    } else cell += char;
  }
  row.push(cell);
  if (row.some((value) => value.trim() !== "")) rows.push(row);
  return rows;
}

const ALIASES: Record<string, string[]> = {
  full_name: ["name", "full name", "fullname", "player", "player name"],
  phone: ["phone", "mobile", "mobile number", "phone number", "whatsapp", "contact"],
  email: ["email", "email id", "mail", "email address"],
  role: ["role", "playing role", "primary playing role"],
  batting: ["batting", "batting style", "bat"],
  batting_order: ["batting order", "order", "batting position", "batting order preference"],
  bowling: ["bowling", "bowling style", "bowl"],
  area: ["area", "city", "place", "location"],
  notes: ["notes", "remarks", "comments"],
  ch_profile: ["cricheroes", "cricheroes profile", "profile", "profile link"],
};

export function headerMap(header: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  header.forEach((raw, index) => {
    const name = raw.trim().toLowerCase().replace(/[_-]+/g, " ");
    for (const [field, names] of Object.entries(ALIASES)) {
      if (names.includes(name) && map[field] === undefined) map[field] = index;
    }
  });
  return map;
}

function pick(value: string, options: readonly string[], fallback: string): string {
  const clean = value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  if (clean === "") return fallback;
  const exact = options.find((option) => option.toLowerCase().replace(/[^a-z0-9]/g, "") === clean);
  if (exact) return exact;
  const loose = options.find((option) => option.toLowerCase().replace(/[^a-z0-9]/g, "").startsWith(clean) || clean.startsWith(option.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5)));
  return loose ?? value.trim();
}

export function normalizeRow(raw: Record<string, string>, lists: { roles: readonly string[]; batting: readonly string[]; order: readonly string[]; bowling: readonly string[] }): Record<string, string> {
  return {
    ...raw,
    role: pick(raw.role ?? "", lists.roles, "Batter"),
    batting: pick((raw.batting ?? "").replace(/^r(hb)?$/i, "Right-hand").replace(/^l(hb)?$/i, "Left-hand"), lists.batting, "Right-hand"),
    batting_order: pick(raw.batting_order ?? "", lists.order, "Anywhere the team needs"),
    bowling: raw.bowling ? pick(raw.bowling, lists.bowling, "") : "",
    phone: (raw.phone ?? "").replace(/[\s()-]/g, ""),
  };
}
