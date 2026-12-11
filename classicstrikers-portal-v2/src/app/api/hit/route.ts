import { sql } from "@/lib/db";
import { originOk } from "@/lib/http";
import { allow, clientKey } from "@/lib/rate";

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

export async function POST(request: Request) {
  if (!originOk(request)) return new Response(null, { status: 204 });
  const raw = (await request.text()).slice(0, 120);
  const path = raw.replace(UUID, ":id").replace(/\/(me|register\/done)\/[^/]*$/, "/$1/:token");
  if (!/^\/[a-z0-9:/_.-]{0,80}$/i.test(path) || path.startsWith("/desk") || path.startsWith("/api")) return new Response(null, { status: 204 });
  if (!(await allow(`hit:${clientKey(request)}`, 300, 60 * 60 * 1000))) return new Response(null, { status: 204 });
  try {
    await sql(
      `insert into page_views (day, path, hits) values (current_date, $1, 1)
       on conflict (day, path) do update set hits = page_views.hits + 1`,
      [path],
    );
  } catch {
    // counting is best effort
  }
  return new Response(null, { status: 204 });
}
