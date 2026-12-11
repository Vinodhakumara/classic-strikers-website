import "server-only";

import { sql } from "@/lib/db";

type Bucket = { count: number; reset: number };

const globalRate = globalThis as unknown as { strikersBuckets?: Map<string, Bucket> };
const buckets = (globalRate.strikersBuckets ??= new Map<string, Bucket>());

function allowInMemory(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 2000) {
    for (const [name, bucket] of buckets) {
      if (now > bucket.reset) buckets.delete(name);
    }
  }
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export async function allow(key: string, limit: number, windowMs: number): Promise<boolean> {
  try {
    const rows = await sql<{ hits: number }>(
      `insert into rate_limits (key, hits, reset_at)
       values ($1, 1, now() + ($2::int * interval '1 millisecond'))
       on conflict (key) do update set
         hits = case when rate_limits.reset_at < now() then 1 else rate_limits.hits + 1 end,
         reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end
       returning hits`,
      [key, windowMs],
    );
    if (Math.random() < 0.02) {
      await sql(`delete from rate_limits where reset_at < now() - interval '1 day'`);
    }
    return Number(rows[0]?.hits ?? 1) <= limit;
  } catch {
    return allowInMemory(key, limit, windowMs);
  }
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  return ip.slice(0, 64);
}
