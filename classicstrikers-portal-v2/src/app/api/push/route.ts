import { sql } from "@/lib/db";
import { forbidden, originOk } from "@/lib/http";
import { publicKey } from "@/lib/push";
import { allow, clientKey } from "@/lib/rate";

export async function GET() {
  return Response.json({ key: await publicKey() }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  if (!originOk(request)) return forbidden();
  if (!(await allow(`push:${clientKey(request)}`, 20, 60 * 60 * 1000))) return new Response(null, { status: 429 });
  let data: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown }; remove?: unknown };
  try {
    data = JSON.parse((await request.text()).slice(0, 4000));
  } catch {
    return new Response(null, { status: 400 });
  }
  const endpoint = typeof data.endpoint === "string" ? data.endpoint : "";
  if (!/^https:\/\/[^\s]{10,600}$/.test(endpoint)) return new Response(null, { status: 400 });
  if (data.remove === true) {
    await sql(`delete from push_subscriptions where endpoint = $1`, [endpoint]);
    return new Response(null, { status: 204 });
  }
  const p256dh = typeof data.keys?.p256dh === "string" ? data.keys.p256dh : "";
  const auth = typeof data.keys?.auth === "string" ? data.keys.auth : "";
  if (!p256dh || !auth || p256dh.length > 200 || auth.length > 100) return new Response(null, { status: 400 });
  const count = await sql<{ n: number | string }>(`select count(*)::int as n from push_subscriptions`);
  if (Number(count[0]?.n ?? 0) >= 5000) return new Response(null, { status: 429 });
  await sql(`insert into push_subscriptions (endpoint, p256dh, auth) values ($1, $2, $3) on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth`, [endpoint, p256dh, auth]);
  return new Response(null, { status: 204 });
}
