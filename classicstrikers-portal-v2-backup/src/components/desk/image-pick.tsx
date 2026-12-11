"use client";

import { useState } from "react";

const MAX_SIDE = 1600;
const SAFE_BYTES = 2 * 1024 * 1024;
const KEEP = new Set(["image/png", "image/jpeg", "image/webp"]);

async function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function prepare(file: File): Promise<File> {
  if (file.size <= SAFE_BYTES && KEEP.has(file.type)) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  let blob = await encode(canvas, "image/webp", 0.9);
  if (!blob || blob.type !== "image/webp") blob = await encode(canvas, "image/png", 1);
  if (blob && blob.size > 3 * 1024 * 1024) blob = await encode(canvas, "image/jpeg", 0.85);
  if (!blob) throw new Error("encode");
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  return new File([blob], `picture.${ext}`, { type: blob.type });
}

export function ImagePick({ required = false, className = "" }: { required?: boolean; className?: string }) {
  const [problem, setProblem] = useState("");
  const [note, setNote] = useState("");

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    setProblem("");
    setNote("");
    if (!file) return;
    try {
      const ready = await prepare(file);
      if (ready !== file) {
        const transfer = new DataTransfer();
        transfer.items.add(ready);
        input.files = transfer.files;
        setNote(`Resized for upload (${Math.max(1, Math.round(ready.size / 1024))} KB).`);
      }
    } catch {
      if (file.size > 4 * 1024 * 1024 || !KEEP.has(file.type)) {
        input.value = "";
        setProblem("This picture could not be prepared. Use a JPG, PNG or WebP picture under 4 MB.");
      }
    }
  }

  return (
    <span className="grid gap-1">
      <input type="file" name="photo" accept="image/*" required={required} onChange={onChange} className={className} />
      {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
      {problem ? (
        <span role="alert" className="text-xs font-semibold text-destructive">
          {problem}
        </span>
      ) : null}
    </span>
  );
}
