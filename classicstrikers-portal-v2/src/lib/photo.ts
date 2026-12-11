import "server-only";

import sharp from "sharp";
import { sql } from "@/lib/db";

const MAX_UPLOAD = 10 * 1024 * 1024;

export function photoFile(form: FormData): File | null {
  const value = form.get("photo");
  return value instanceof File && value.size > 0 ? value : null;
}

export async function processPhoto(file: File): Promise<Buffer | null> {
  if (file.size > MAX_UPLOAD) return null;
  try {
    return await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 })
      .rotate()
      .resize(480, 600, { fit: "cover", position: "attention" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch {
    return null;
  }
}

export async function storePhoto(registrationId: string, data: Buffer): Promise<void> {
  await sql(
    `insert into player_photos (registration_id, mime, data) values ($1, 'image/jpeg', $2)
     on conflict (registration_id) do update set data = excluded.data, mime = excluded.mime, updated_at = now()`,
    [registrationId, data],
  );
}

export async function processMedia(
  file: File,
  kind: "gallery" | "sponsor" | "logo" | "hero" | "team",
): Promise<{ data: Buffer; mime: string } | null> {
  if (file.size > MAX_UPLOAD) return null;
  try {
    const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 80_000_000 }).rotate();
    if (kind === "team") {
      const data = await input.resize(400, 400, { fit: "inside", withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer();
      return { data, mime: "image/png" };
    }
    if (kind === "logo") {
      const data = await input.resize(800, 1000, { fit: "inside", withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer();
      return { data, mime: "image/png" };
    }
    if (kind === "sponsor") {
      const data = await input.resize(360, 160, { fit: "inside", withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer();
      return { data, mime: "image/png" };
    }
    const data = await input
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return { data, mime: "image/jpeg" };
  } catch {
    return null;
  }
}
