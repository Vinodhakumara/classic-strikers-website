import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { idOk } from "@/lib/content";
import { sql } from "@/lib/db";
import { forbidden, originOk } from "@/lib/http";
import { VOTER_COOKIE } from "@/lib/polls";
import { allow, clientKey } from "@/lib/rate";

export async function POST(request: Request) {
  if (!originOk(request)) return forbidden();
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const choice = Number(form.get("choice"));
  const done = (flag: string) => new NextResponse(null, { status: 303, headers: { location: `/polls?${flag}#p-${id}`, "cache-control": "no-store" } });
  if (!idOk(id) || !Number.isInteger(choice) || choice < 0) return done("vote=invalid");
  if (!(await allow(`poll:${clientKey(request)}`, 30, 60 * 60 * 1000))) return done("vote=slow");

  const poll = await sql<{ options: unknown; open: boolean }>(`select options, open from polls where id = $1`, [id]);
  const options = Array.isArray(poll[0]?.options) ? (poll[0].options as string[]) : [];
  if (!poll[0] || !poll[0].open || choice >= options.length) return done("vote=closed");

  const existing = request.headers.get("cookie")?.match(new RegExp(`${VOTER_COOKIE}=([0-9a-f-]{36})`))?.[1];
  const voter = existing ?? randomUUID();
  await sql(`insert into poll_votes (poll_id, voter, choice) values ($1, $2, $3) on conflict (poll_id, voter) do nothing`, [id, voter, choice]);
  const response = done("vote=thanks");
  response.cookies.set(VOTER_COOKIE, voter, { httpOnly: true, sameSite: "lax", secure: request.url.startsWith("https"), maxAge: 60 * 60 * 24 * 365, path: "/" });
  return response;
}
