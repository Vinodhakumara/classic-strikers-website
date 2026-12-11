// Pretend to be many people watching the auction, to see how the site copes before match day.
// Usage: node scripts/loadtest.mjs [site address] [viewers] [seconds]
// Viewers behave like the real board: they reload the page only when the live check reports a change.
// To make changes happen, put a player on the block and set DESK_PASSWORD: the test then raises the bid every 4 seconds.
const base = (process.argv[2] ?? "http://127.0.0.1:4177").replace(/\/$/, "");
const viewers = Number(process.argv[3] ?? 100);
const seconds = Number(process.argv[4] ?? 20);

const polls = [];
const pages = [];
let failures = 0;
const stop = Date.now() + seconds * 1000;

async function timed(url, bucket) {
  const started = performance.now();
  try {
    const response = await fetch(url, { cache: "no-store" });
    await response.arrayBuffer();
    if (!response.ok) failures += 1;
    bucket.push(performance.now() - started);
  } catch {
    failures += 1;
  }
}

async function viewer() {
  await new Promise((resolve) => setTimeout(resolve, Math.random() * 2000));
  let seen = null;
  while (Date.now() < stop) {
    const started = performance.now();
    try {
      const response = await fetch(`${base}/api/auction/live`, { cache: "no-store" });
      const { v } = await response.json();
      polls.push(performance.now() - started);
      if (v !== seen) {
        seen = v;
        await timed(`${base}/board`, pages);
      }
    } catch {
      failures += 1;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500 + Math.random() * 500));
  }
}

async function bidder() {
  const password = process.env.DESK_PASSWORD;
  if (!password) return;
  const login = await fetch(`${base}/api/desk/login`, { method: "POST", headers: { origin: base, "content-type": "application/x-www-form-urlencoded" }, body: `password=${encodeURIComponent(password)}`, redirect: "manual" });
  const cookie = (login.headers.getSetCookie?.() ?? []).map((value) => value.split(";")[0]).join("; ");
  while (Date.now() < stop) {
    await new Promise((resolve) => setTimeout(resolve, 4000));
    await fetch(`${base}/api/desk/auction`, { method: "POST", headers: { origin: base, cookie, "content-type": "application/x-www-form-urlencoded" }, body: "intent=bid&bump=50", redirect: "manual" });
  }
}

const pct = (list, p) => (list.length === 0 ? 0 : [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * p))]);
const line = (name, list) => `${name}: ${list.length} requests, median ${pct(list, 0.5).toFixed(0)} ms, 95th ${pct(list, 0.95).toFixed(0)} ms, slowest ${pct(list, 1).toFixed(0)} ms`;

console.log(`${viewers} viewers on ${base} for ${seconds} seconds...`);
await Promise.all([bidder(), ...Array.from({ length: viewers }, () => viewer())]);
console.log(line("Live check", polls));
console.log(line("Board page", pages));
console.log(`Failed requests: ${failures}`);
console.log(pct(pages, 0.95) < 1500 && failures === 0 ? "Looks fine." : "Slow or failing: the database or the host may be too small or too far away.");
