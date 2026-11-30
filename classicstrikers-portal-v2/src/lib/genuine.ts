const FAKE_NAMES = new Set([
  "test", "tester", "testing", "asdf", "asdfgh", "qwerty", "abc", "abcd", "xyz", "demo", "fake",
  "name", "none", "na", "nil", "user", "player", "sample", "dummy", "random", "admin", "unknown",
]);

export function genuineName(input: string): boolean {
  const parts = input.trim().split(/\s+/);
  if (parts.length < 2) return false;
  const letters = input.replace(/[^\p{L}]/gu, "");
  if (letters.length < 4) return false;
  if (/(.)\1{3,}/iu.test(input)) return false;
  return !parts.some((part) => FAKE_NAMES.has(part.toLowerCase().replace(/[^a-z]/g, "")));
}

function hasRun(digits: string, step: 1 | -1, length: number): boolean {
  let run = 1;
  for (let i = 1; i < digits.length; i++) {
    run = Number(digits[i]) - Number(digits[i - 1]) === step ? run + 1 : 1;
    if (run >= length) return true;
  }
  return false;
}

/** Indian mobile number, 10 digits, optionally typed with +91, 91 or 0. Returns the 10 digits. */
export function genuineMobile(input: string): string | null {
  let digits = input.replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(digits)) return null;
  digits = digits.replace(/^\+/, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  if (new Set(digits).size < 4) return null;
  if (/(\d)\1{5,}/.test(digits)) return null;
  if (hasRun(digits, 1, 6) || hasRun(digits, -1, 6)) return null;
  if (/^(\d{2})\1{4}$/.test(digits) || /^(\d{5})\1$/.test(digits)) return null;
  return digits;
}

const THROWAWAY_DOMAINS = new Set([
  "mailinator.com", "guerrillamail.com", "guerrillamail.net", "sharklasers.com", "10minutemail.com",
  "10minutemail.net", "tempmail.com", "temp-mail.org", "temp-mail.io", "tempmailo.com", "yopmail.com",
  "yopmail.net", "trashmail.com", "getnada.com", "nada.email", "dispostable.com", "maildrop.cc",
  "throwawaymail.com", "fakeinbox.com", "mohmal.com", "emailondeck.com", "mintemail.com",
  "spamgourmet.com", "mailnesia.com", "tempail.com", "burnermail.io", "moakt.com", "mytemp.email",
  "example.com", "example.org", "example.net", "test.com", "test.in", "abc.com", "xyz.com",
  "email.com", "mail.test", "domain.com", "company.com", "fake.com", "nomail.com", "noemail.com",
]);

const FAKE_LOCALS = new Set([
  "test", "testing", "abc", "abcd", "abcde", "xyz", "asd", "asdf", "qwerty", "demo", "sample", "fake",
  "noemail", "nomail", "none", "na", "nil", "user", "admin", "email", "mail", "name", "random", "dummy",
  "abc123", "test123", "xyz123", "aaa", "aaaa", "abcdef", "info",
]);

export function emailDomain(email: string): string {
  return email.slice(email.lastIndexOf("@") + 1).toLowerCase();
}

export function genuineEmail(input: string): string | null {
  const email = input.trim().toLowerCase();
  if (email.length > 120 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(email)) return null;
  const local = email.slice(0, email.lastIndexOf("@"));
  if (local.length < 3 || local.startsWith(".") || local.endsWith(".") || local.includes("..")) return null;
  if (FAKE_LOCALS.has(local.replace(/[._+-]/g, ""))) return null;
  if (/(.)\1{4,}/.test(local)) return null;
  if (THROWAWAY_DOMAINS.has(emailDomain(email))) return null;
  return email;
}
