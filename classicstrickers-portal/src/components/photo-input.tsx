"use client";

import { Camera } from "lucide-react";
import { useId, useState } from "react";

const MAX_SIDE = 1400;

async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function PhotoInput({
  required = false,
  currentUrl,
  label = "Your photo",
}: {
  required?: boolean;
  currentUrl?: string;
  label?: string;
}) {
  const id = useId();
  const [preview, setPreview] = useState<string | null>(currentUrl ?? null);
  const [problem, setProblem] = useState("");

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    setProblem("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      input.value = "";
      setProblem("Choose a photo file (JPG, PNG or WebP).");
      return;
    }
    const small = await shrink(file);
    if (small !== file) {
      const transfer = new DataTransfer();
      transfer.items.add(small);
      input.files = transfer.files;
    }
    setPreview(URL.createObjectURL(small));
  }

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="flex items-center gap-4">
        <div className="grid aspect-[4/5] w-28 shrink-0 place-items-center overflow-hidden border border-foreground/25 bg-card">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Your photo preview" className="size-full object-cover" />
          ) : (
            <Camera className="size-8 text-muted-foreground" aria-hidden="true" />
          )}
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-1.5 text-sm">
          <input
            id={id}
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            required={required}
            onChange={onChange}
            className="w-full min-w-0 max-w-full text-sm file:mr-3 file:h-10 file:border file:border-foreground/25 file:bg-card file:px-3 file:text-sm"
          />
          <p className="text-muted-foreground">
            A clear, front-facing photo with good light. It is cropped to portrait and shown with your name at the auction.
          </p>
          {problem ? (
            <p role="alert" className="text-destructive">
              {problem}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
