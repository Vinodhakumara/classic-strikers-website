import "server-only";

import * as webpush from "web-push";
import { sql } from "@/lib/db";

type Keys = { publicKey: string; privateKey: string };

async function keys(): Promise<Keys> {
  const rows = await sql<{ key: string; value: string }>(`select key, value from settings where key in ('vapid_public', 'vapid_private')`);
  const publicKey = rows.find((row) => row.key === "vapid_public")?.value;
  const privateKey = rows.find((row) => row.key === "vapid_private")?.value;
  if (publicKey && privateKey) return { publicKey, privateKey };
  const fresh = webpush.generateVAPIDKeys();
  for (const [key, value] of [["vapid_public", fresh.publicKey], ["vapid_private", fresh.privateKey]]) {
    await sql(`insert into settings (key, value) values ($1, $2) on conflict (key) do nothing`, [key, value]);
  }
  const again = await sql<{ key: string; value: string }>(`select key, value from settings where key in ('vapid_public', 'vapid_private')`);
  return { publicKey: again.find((row) => row.key === "vapid_public")?.value ?? fresh.publicKey, privateKey: again.find((row) => row.key === "vapid_private")?.value ?? fresh.privateKey };
}

export async function publicKey(): Promise<string> {
  return (await keys()).publicKey;
}

export async function subscriberCount(): Promise<number> {
  const rows = await sql<{ n: number | string }>(`select count(*)::int as n from push_subscriptions`);
  return Number(rows[0]?.n ?? 0);
}

export async function notifyAll(title: string, body: string, url: string): Promise<number> {
  const pair = await keys();
  webpush.setVapidDetails("mailto:club@example.com", pair.publicKey, pair.privateKey);
  const subs = await sql<{ endpoint: string; p256dh: string; auth: string }>(`select endpoint, p256dh, auth from push_subscriptions`);
  const payload = JSON.stringify({ title: title.slice(0, 80), body: body.slice(0, 160), url: url.startsWith("/") ? url : "/" });
  let sent = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, { TTL: 3600 });
        sent += 1;
      } catch (error) {
        const code = (error as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sql(`delete from push_subscriptions where endpoint = $1`, [sub.endpoint]);
      }
    }),
  );
  return sent;
}
