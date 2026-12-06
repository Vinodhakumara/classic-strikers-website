import "server-only";

import { resolveMx, resolve4, resolve6 } from "node:dns/promises";
import { emailDomain } from "@/lib/genuine";

const MISSING = new Set(["ENOTFOUND", "ENODATA", "ENOENT"]);

function withTimeout<T>(task: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    task,
    new Promise<T>((_, reject) => setTimeout(() => reject(Object.assign(new Error("timeout"), { code: "ETIMEOUT" })), ms)),
  ]);
}

/** True unless the mail domain definitely does not exist. A flaky lookup never blocks a player. */
export async function mailDomainExists(email: string): Promise<boolean> {
  const domain = emailDomain(email);
  try {
    const records = await withTimeout(resolveMx(domain), 3000);
    if (records.length > 0) return true;
  } catch (error) {
    const code = (error as { code?: string }).code ?? "";
    if (!MISSING.has(code)) return true;
  }
  try {
    const found = await withTimeout(Promise.any([resolve4(domain), resolve6(domain)]), 3000);
    return found.length > 0;
  } catch (error) {
    const reasons = error instanceof AggregateError ? error.errors : [error];
    return !reasons.every((reason) => MISSING.has((reason as { code?: string }).code ?? ""));
  }
}
