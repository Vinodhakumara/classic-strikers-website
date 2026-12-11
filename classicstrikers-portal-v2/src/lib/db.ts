import "server-only";

import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

const globalDb = globalThis as unknown as {
  strikersPool?: pg.Pool;
  strikersLocal?: Promise<PGlite>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    globalDb.strikersPool ??= new pg.Pool({ connectionString: databaseUrl, max: 10 });
    return (await globalDb.strikersPool.query(text, params)).rows as T[];
  }
  globalDb.strikersLocal ??= startLocal().catch((error: unknown) => {
    globalDb.strikersLocal = undefined;
    throw error;
  });
  return (await (await globalDb.strikersLocal).query<T>(text, params)).rows;
}

async function startLocal(): Promise<PGlite> {
  const building = process.env.NEXT_PHASE === "phase-production-build";
  const dataDir = building ? "" : (process.env.STRIKERS_DATA_DIR?.trim() ?? "");
  const db = dataDir === "" ? new PGlite() : new PGlite(dataDir);
  const files = (await readdir("migrations").catch(() => []))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  await db.exec(`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`);
  const done = new Set((await db.query<{ name: string }>(`select name from schema_migrations`)).rows.map((row) => row.name));
  for (const file of files.filter((name) => !done.has(name))) {
    await db.exec(`begin;\n${await readFile(`migrations/${file}`, "utf8")}\ninsert into schema_migrations (name) values ('${file.replace(/'/g, "''")}');\ncommit;`);
  }
  return db;
}

type Cached = { at: number; rows: Promise<unknown[]> };
const readCache = globalThis as unknown as { strikersReads?: Map<string, Cached> };
const reads = (readCache.strikersReads ??= new Map<string, Cached>());
const READ_TTL_MS = 10_000;

/** For rarely changing public reads. The desk clears it after every save, so edits show at once. */
export function sqlCached<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const key = `${text}\u0000${JSON.stringify(params)}`;
  const held = reads.get(key);
  if (held && Date.now() - held.at < READ_TTL_MS) return held.rows as Promise<T[]>;
  if (reads.size > 500) reads.clear();
  const rows = sql<T>(text, params);
  reads.set(key, { at: Date.now(), rows });
  rows.catch(() => {
    if (reads.get(key)?.rows === rows) reads.delete(key);
  });
  return rows;
}

export function clearReadCache(): void {
  reads.clear();
}
