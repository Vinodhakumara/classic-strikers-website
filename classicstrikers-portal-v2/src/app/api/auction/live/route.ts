import { getLiveEvent } from "@/lib/data";

type Snapshot = Awaited<ReturnType<typeof getLiveEvent>>;

const TTL_MS = 700;
const cache = globalThis as unknown as { strikersLive?: { at: number; pending: Promise<Snapshot> } };

function snapshot(): Promise<Snapshot> {
  const held = cache.strikersLive;
  if (held && Date.now() - held.at < TTL_MS) return held.pending;
  const pending = getLiveEvent();
  cache.strikersLive = { at: Date.now(), pending };
  pending.catch(() => {
    if (cache.strikersLive?.pending === pending) cache.strikersLive = undefined;
  });
  return pending;
}

export async function GET() {
  try {
    return Response.json(await snapshot(), { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ v: "", event: null }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
