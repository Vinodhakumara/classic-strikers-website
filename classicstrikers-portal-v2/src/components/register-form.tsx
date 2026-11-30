"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { createContext, useContext, useRef, useState } from "react";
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
  rules: 3,
  consent: 3,
};

export function RegisterForm({ action, children, className }: { action: string; children: React.ReactNode; className?: string }) {
  const [state, setState] = useState<FormState>({ pending: false, error: "", jump: null });
  const busy = useRef(false);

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
          failure = `The server could not save this (error ${response.status}). Try a smaller photo, then try again. If it keeps failing, tell the desk.`;
          jumpStep = 0;
        }
        if (location.startsWith("/register/done")) {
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
    if (failure) setTimeout(() => document.getElementById("register-error")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
    setState((current) => ({
      pending: false,
      error: failure,
      jump: jumpStep === null ? current.jump : { step: jumpStep, id: (current.jump?.id ?? 0) + 1 },
    }));
  }

  return (
    <FormContext.Provider value={state}>
      <form action={action} method="post" encType="multipart/form-data" onSubmit={onSubmit} className={className}>
        {children}
      </form>
    </FormContext.Provider>
  );
}

export function SubmitError() {
  const { error } = useRegisterForm();
  if (!error) return null;
  return (
    <p id="register-error" role="alert" className="flex scroll-mt-4 items-start gap-2 border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
      <span>{error}</span>
    </p>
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
