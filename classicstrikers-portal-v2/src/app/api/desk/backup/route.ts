import { isDesk } from "@/lib/auth";
import { logAction } from "@/lib/audit";
import { buildBackup } from "@/lib/backup";

export async function GET() {
  if (!(await isDesk())) return new Response("Sign in to the club desk first.", { status: 403 });
  const backup = await buildBackup();
  await logAction("Downloaded a backup");
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="classic-strikers-backup-${day}.json"`,
      "cache-control": "no-store",
    },
  });
}
