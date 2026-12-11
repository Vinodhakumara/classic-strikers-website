"use client";

import { Loader2, XCircle } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { noticeText } from "@/components/flash";
import { Button } from "@/components/ui/button";

export type Jump = { step: number; id: number };

type FormState = { pending: boolean; error: string; jump: Jump | null };

const FormContext = createContext<FormState>({ pending: false, error: "", jump: null });

export function useRegisterForm(): FormState {
  return useContext(FormContext);
}

const stepFor: Record<string, number> = {
  name: 0,
  phone: 0,
  email: 0,
  taken: 0,
  email_taken: 0,
  photo: 0,
  invalid: 0,
  profile_taken: 2,
  profile: 2,
  stats: 2,
  rules: 3,
  consent: 3,
};

export function RegisterForm({ action, children, className }: { action: string; children: React.ReactNode; className?: string }) {
  const [state, setState] = useState<FormState>({ pending: false, error: "", jump: null });
  const busy = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const draftKey = `register-draft:${action}`;

  useEffect(() => {
    const el = form.current;
    if (!el) return;
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) ?? "null") as Record<string, string | boolean> | null;
      if (saved) {
        for (const [name, value] of Object.entries(saved)) {
          const field = el.elements.namedItem(name);
          if (field instanceof HTMLInputElement && field.type === "checkbox") field.checked = value === true;
          else if (field instanceof HTMLInputElement && field.type !== "file" && field.type !== "radio" && typeof value === "string" && field.value === "") field.value = value;
          else if ((field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) && typeof value === "string" && field.value === "") field.value = value;
        }
      }
    } catch {
      localStorage.removeItem(draftKey);
    }
    const save = () => {
      const data: Record<string, string | boolean> = {};
      for (const field of Array.from(el.elements)) {
        if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) || !field.name) continue;
        if (field instanceof HTMLInputElement && (field.type === "file" || field.type === "radio" || field.type === "password" || field.type === "hidden")) continue;
        data[field.name] = field instanceof HTMLInputElement && field.type === "checkbox" ? field.checked : field.value;
      }
      localStorage.setItem(draftKey, JSON.stringify(data));
    };
    el.addEventListener("input", save);
    el.addEventListener("change", save);
    return () => {
      el.removeEventListener("input", save);
      el.removeEventListener("change", save);
    };
  }, [draftKey]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setState((current) => ({ ...current, pending: true, error: "" }));
    let failure = "";
    let jumpStep: number | null = null;
    try {
      const response = await fetch(action, {
        method: "POST",
        body: new FormData(event.currentTarget),
        headers: { "x-requested-with": "fetch" },
        credentials: "same-origin",
      });
      if (response.status === 413) {
        failure = "The photo is too large to send. Choose a smaller photo and try again.";
        jumpStep = 0;
      } else {
        const data = (await response.json().catch(() => ({}))) as { location?: string };
        const location = data.location ?? "";
        if (!location) {
          failure = `The server could not save this (error ${response.status}). Try a smaller photo, then try again. If it keeps failing, tell the organisers.`;
          jumpStep = 0;
        }
        if (location.startsWith("/register/done")) {
          localStorage.removeItem(draftKey);
          window.location.assign(location);
          return;
        }
        if (location) {
          const code = new URL(location, window.location.origin).searchParams.get("notice") ?? "";
          failure = noticeText(code) ?? "Something went wrong. Check the form and try again.";
          jumpStep = stepFor[code] ?? null;
        }
      }
    } catch {
      failure = "Could not reach the server. Check your internet connection and press submit again. Your answers are still here.";
    }
    busy.current = false;
    if (failure) {
      setTimeout(() => {
        const box = document.getElementById("register-error");
        box?.scrollIntoView({ behavior: "smooth", block: "center" });
        box?.focus({ preventScroll: true });
      }, 50);
    }
    setState((current) => ({
      pending: false,
      error: failure,
      jump: jumpStep === null ? current.jump : { step: jumpStep, id: (current.jump?.id ?? 0) + 1 },
    }));
  }

  return (
    <FormContext.Provider value={state}>
      <form ref={form} action={action} method="post" encType="multipart/form-data" onSubmit={onSubmit} className={className}>
        {children}
      </form>
    </FormContext.Provider>
  );
}

export function SubmitError() {
  const { error } = useRegisterForm();
  if (!error) return null;
  return (
    <div
      key={error}
      id="register-error"
      role="alert"
      tabIndex={-1}
      className="notice-shake sticky top-2 z-30 flex scroll-mt-4 items-start gap-3 border-2 border-destructive bg-destructive px-4 py-4 text-base text-white shadow-xl outline-none dark:text-[#1c1412]"
    >
      <XCircle className="mt-0.5 size-7 shrink-0" aria-hidden="true" />
      <div className="grid gap-1">
        <p className="text-lg font-bold">Registration not sent</p>
        <p className="font-medium">{error}</p>
        <p className="text-sm opacity-90">Nothing was saved yet. Fix this and press submit again.</p>
      </div>
    </div>
  );
}

export function SubmitRow() {
  const { pending } = useRegisterForm();
  return (
    <Button type="submit" className="h-12 px-8 text-base" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Submitting
        </>
      ) : (
        "Submit my registration"
      )}
    </Button>
  );
}
