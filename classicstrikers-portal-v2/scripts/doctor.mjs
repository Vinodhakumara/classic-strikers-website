import net from "node:net";
import os from "node:os";

const lines = [];
let failed = false;
function say(ok, text) {
  if (!ok) failed = true;
  const line = `${ok ? "OK  " : "FAIL"} ${text}`;
  lines.push(line);
  console.log(line);
}

console.log(`Computer: ${os.platform()} ${os.arch()}, Node ${process.versions.node}, ${Math.round(os.totalmem() / 1024 ** 3)} GB memory\n`);

const major = Number(process.versions.node.split(".")[0]);
say(major >= 20, `Node.js ${process.versions.node} ${major >= 20 ? "is new enough" : "is too old, install the LTS version from nodejs.org"}`);

try {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  const result = await db.query("select 1 as ok");
  say(result.rows[0]?.ok === 1, "Built-in database starts");
  await db.close();
} catch (error) {
  say(false, `Built-in database could not start: ${error instanceof Error ? error.message : error}`);
}

try {
  const sharp = (await import("sharp")).default;
  await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } }).jpeg().toBuffer();
  say(true, "Image tools work");
} catch (error) {
  say(false, `Image tools (sharp) could not load: ${error instanceof Error ? error.message : error}`);
}

await new Promise((resolve) => {
  const server = net.createServer();
  server.once("error", (error) => {
    say(false, `Port 4177 is not free (${error.code}). Close any other copy of the site and try again`);
    resolve();
  });
  server.listen(4177, "127.0.0.1", () => {
    say(true, "Port 4177 is free");
    server.close(() => resolve());
  });
});

console.log(failed ? "\nSomething above failed. Send a photo or copy of these lines." : "\nAll checks passed.");
process.exit(failed ? 1 : 0);
