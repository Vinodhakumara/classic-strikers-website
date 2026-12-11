import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const source = process.env.STRIKERS_DATA_DIR?.trim() || path.resolve(".data");
if (!existsSync(source)) {
  console.log("backup: no .data folder yet, nothing to copy");
  process.exit(0);
}
const root = path.resolve("backups");
mkdirSync(root, { recursive: true });
const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
cpSync(source, path.join(root, `data-${stamp}`), { recursive: true });
const old = readdirSync(root).filter((name) => name.startsWith("data-")).sort().slice(0, -10);
for (const name of old) rmSync(path.join(root, name), { recursive: true, force: true });
console.log(`backup: saved backups/data-${stamp} (keeping the latest 10)`);
