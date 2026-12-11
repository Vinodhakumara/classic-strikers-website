import "server-only";

import { logAction } from "@/lib/audit";
import { field, redirectTo } from "@/lib/http";
import { notifyAll } from "@/lib/push";
import { allow } from "@/lib/rate";

export async function alertAction(request: Request, form: FormData) {
  const back = (notice: string) => redirectTo(request, `/desk?tab=alerts&notice=${notice}`);
  const title = field(form, "title");
  const body = field(form, "body");
  const link = field(form, "url") || "/";
  if (title.length < 2 || title.length > 80 || body.length > 160 || !link.startsWith("/")) return back("alert_bad");
  if (!(await allow("alerts:send", 20, 60 * 60 * 1000))) return back("slow");
  const sent = await notifyAll(title, body, link);
  await logAction("Sent an alert", `${title} (${sent} devices)`);
  return back(`alert_sent-${sent}`);
}
