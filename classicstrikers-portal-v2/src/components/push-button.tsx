"use client";

import { Bell, BellOff } from "lucide-react";
import { useEffect, useState } from "react";

type State = "unsupported" | "off" | "on" | "blocked";

function toBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = base64.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

export function PushButton({ className = "" }: { className?: string }) {
  const [state, setState] = useState<State>("unsupported");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    navigator.serviceWorker.ready
      .then((registration) => registration.pushManager.getSubscription())
      .then((sub) => setState(Notification.permission === "denied" ? "blocked" : sub ? "on" : "off"))
      .catch(() => setState("off"));
  }, []);

  if (state === "unsupported") return null;

  async function toggle() {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      if (existing) {
        await fetch("/api/push", { method: "POST", body: JSON.stringify({ endpoint: existing.endpoint, remove: true }) });
        await existing.unsubscribe();
        setState("off");
        return;
      }
      if ((await Notification.requestPermission()) !== "granted") {
        setState(Notification.permission === "denied" ? "blocked" : "off");
        return;
      }
      const { key } = (await (await fetch("/api/push")).json()) as { key: string };
      const sub = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key) });
      await fetch("/api/push", { method: "POST", body: JSON.stringify(sub.toJSON()) });
      setState("on");
    } catch {
      setState("off");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={toggle} disabled={busy || state === "blocked"} className={`inline-flex min-h-11 items-center gap-2 text-sm underline decoration-current/30 underline-offset-4 disabled:opacity-60 ${className}`}>
      {state === "on" ? <BellOff className="size-4" aria-hidden="true" /> : <Bell className="size-4" aria-hidden="true" />}
      {state === "on" ? "Turn off match alerts" : state === "blocked" ? "Alerts are blocked in your browser settings" : "Get match alerts on this device"}
    </button>
  );
}
