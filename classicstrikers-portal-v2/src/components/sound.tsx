"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

const KEY = "cs_sound";
const listeners = new Set<() => void>();
let context: AudioContext | null = null;

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

const enabledNow = () => window.localStorage.getItem(KEY) === "on";

function tone(frequency: number, start: number, length: number, volume = 0.25) {
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, context.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + start + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(context.currentTime + start);
  oscillator.stop(context.currentTime + start + length + 0.05);
}

export function beep() {
  if (enabledNow()) tone(880, 0, 0.14);
}

export function timeUp() {
  if (enabledNow()) tone(330, 0, 0.6, 0.35);
}

export function chime() {
  if (!enabledNow()) return;
  tone(523, 0, 0.25);
  tone(659, 0.2, 0.25);
  tone(784, 0.4, 0.5);
}

export function SoundToggle() {
  const on = useSyncExternalStore(subscribe, enabledNow, () => false);

  async function toggle() {
    if (on) {
      window.localStorage.setItem(KEY, "off");
    } else {
      context ??= new AudioContext();
      await context.resume();
      window.localStorage.setItem(KEY, "on");
      tone(880, 0, 0.12);
    }
    listeners.forEach((callback) => callback());
  }

  useEffect(() => {
    if (on) {
      context ??= new AudioContext();
      void context.resume().catch(() => {});
    }
  }, [on]);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      className="inline-flex h-11 items-center gap-2 border border-[#f7f1e6]/40 px-4 text-sm tracking-wide text-[#f7f1e6] hover:bg-[#f7f1e6]/10"
    >
      {on ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
      {on ? "Sound on" : "Turn sound on"}
    </button>
  );
}

export function SoldChime() {
  useEffect(() => {
    chime();
  }, []);
  return null;
}
