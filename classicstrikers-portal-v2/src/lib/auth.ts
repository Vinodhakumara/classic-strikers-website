import "server-only";

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { sql } from "@/lib/db";

export const cookieName = "cs_desk";

const cookieMaxAge = 60 * 60 * 12;

export function deskSecret(): string {
  const value = process.env.ADMIN_PASSWORD?.trim() ?? "";
  return value.length >= 8 ? value : "";
}

export function passwordMatches(input: string): boolean {
  const secret = deskSecret();
  if (secret === "") return false;
  const left = Buffer.from(sha(input));
  const right = Buffer.from(sha(secret));
  return timingSafeEqual(left, right);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 32).toString("hex")}`;
}

function verifyHash(password: string, stored: string): boolean {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** The ADMIN_PASSWORD secret always works as the master key; a password changed from the desk works too. */
export async function deskPasswordOk(input: string): Promise<boolean> {
  if (input === "") return false;
  if (passwordMatches(input)) return true;
  const rows = await sql<{ value: string }>(`select value from settings where key = 'admin_password_hash'`);
  return verifyHash(input, rows[0]?.value ?? "");
}

function sha(value: string): string {
  return createHmac("sha256", "classic-strikers-desk").update(value).digest("hex");
}

export type DeskRole = "admin" | "scorer";

function scorerSecret(): string {
  const value = process.env.SCORER_PASSWORD?.trim() ?? "";
  return value.length >= 6 ? value : "";
}

/** Scorers use their own password and can only open Live scoring. */
export async function scorerPasswordOk(input: string): Promise<boolean> {
  if (input === "") return false;
  const secret = scorerSecret();
  if (secret !== "" && timingSafeEqual(Buffer.from(sha(input)), Buffer.from(sha(secret)))) return true;
  const rows = await sql<{ value: string }>(`select value from settings where key = 'scorer_password_hash'`);
  return verifyHash(input, rows[0]?.value ?? "");
}

export function issueToken(role: DeskRole = "admin"): string {
  const secret = deskSecret();
  const exp = Date.now() + cookieMaxAge * 1000;
  const payload = Buffer.from(JSON.stringify({ exp, v: 1, r: role }), "utf8").toString("base64url");
  const mac = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

export function tokenRole(token: string | undefined): DeskRole | null {
  const secret = deskSecret();
  if (!secret || !token) return null;
  const splitAt = token.lastIndexOf(".");
  if (splitAt <= 0) return null;
  const payload = token.slice(0, splitAt);
  const mac = token.slice(splitAt + 1);
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      exp?: number;
      v?: number;
      r?: string;
    };
    if (data.v !== 1 || typeof data.exp !== "number" || data.exp <= Date.now()) return null;
    return data.r === "scorer" ? "scorer" : "admin";
  } catch {
    return null;
  }
}

export function tokenValid(token: string | undefined): boolean {
  return tokenRole(token) === "admin";
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: cookieMaxAge,
  };
}

export async function deskRole(): Promise<DeskRole | null> {
  await connection();
  const jar = await cookies();
  return tokenRole(jar.get(cookieName)?.value);
}

export async function isDesk(): Promise<boolean> {
  return (await deskRole()) === "admin";
}
