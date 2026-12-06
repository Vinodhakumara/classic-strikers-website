import "server-only";

import { NextResponse } from "next/server";
import { isDesk } from "@/lib/auth";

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
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.headers.set("cache-control", "no-store");
  return response;
}

export function forbidden() {
  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}

export async function guardDesk(request: Request) {
  if (!originOk(request)) return forbidden();
  if (!(await isDesk())) return redirectTo(request, "/desk?notice=locked");
  return null;
}
