import { getLiveEvent } from "@/lib/data";

export async function GET() {
  try {
    return Response.json(await getLiveEvent(), { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ v: "", event: null }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
