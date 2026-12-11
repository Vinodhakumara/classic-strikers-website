import "server-only";

import { NextResponse } from "next/server";
import { deskRole, isDesk } from "@/lib/auth";

export function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function originOk(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function redirectTo(request: Request, path: string) {
  if (request.headers.get("x-requested-with") === "fetch") {
    return NextResponse.json({ location: path }, { headers: { "cache-control": "no-store" } });
  }
  return new NextResponse(null, { status: 303, headers: { location: path, "cache-control": "no-store" } });
}

export function forbidden() {
  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}

export async function guardDesk(request: Request) {
  if (!originOk(request)) return forbidden();
  if (!(await isDesk())) return redirectTo(request, "/desk?notice=locked");
  return null;
}

export async function guardScorer(request: Request) {
  if (!originOk(request)) return forbidden();
  if (!(await deskRole())) return redirectTo(request, "/desk?notice=locked");
  return null;
}
