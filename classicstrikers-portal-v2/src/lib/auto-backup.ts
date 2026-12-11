import "server-only";

import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildBackup } from "@/lib/backup";

const DAY_MS = 24 * 60 * 60 * 1000;
const KEEP = 14;

async function newestAge(dir: string): Promise<number> {
  const names = (await readdir(dir).catch(() => [])).filter((name) => name.startsWith("auto-"));
  let newest = 0;
  for (const name of names) newest = Math.max(newest, (await stat(path.join(dir, name))).mtimeMs);
  return Date.now() - newest;
}

async function runOnce() {
  const dir = path.resolve("backups");
  if ((await newestAge(dir)) < DAY_MS) return;
  await mkdir(dir, { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  await writeFile(path.join(dir, `auto-${day}.json`), JSON.stringify(await buildBackup()));
  const old = (await readdir(dir)).filter((name) => name.startsWith("auto-")).sort().slice(0, -KEEP);
  for (const name of old) await rm(path.join(dir, name), { force: true });
}

export function startAutoBackup() {
  const tick = () => runOnce().catch(() => undefined);
  setTimeout(tick, 60 * 1000).unref();
  setInterval(tick, 60 * 60 * 1000).unref();
}
