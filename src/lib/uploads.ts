import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const ALLOWED: Record<string, { ext: string; magic: string }> = {
  "image/jpeg": { ext: ".jpg", magic: "ffd8ff" },
  "image/png": { ext: ".png", magic: "89504e47" },
  "image/webp": { ext: ".webp", magic: "52494646" },
  "application/pdf": { ext: ".pdf", magic: "25504446" },
};

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes.slice(0, 4))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Validates type + magic bytes and writes the file under public/uploads/designs.
 * In production, swap this for Vercel Blob / Cloudinary (see docs/DEPLOYMENT.md).
 */
export async function saveDesignUpload(
  file: File
): Promise<UploadResult> {
  const spec = ALLOWED[file.type];
  if (!spec) {
    return { ok: false, error: "Only JPG, PNG, WebP or PDF files are allowed" };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "File must be 10 MB or smaller" };
  }

  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > 0 && toHex(buf.buffer).slice(0, 6) !== spec.magic) {
    return { ok: false, error: "File content does not match its type" };
  }

  const dir = path.join(process.cwd(), "public", "uploads", "designs");
  await mkdir(dir, { recursive: true });
  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}${spec.ext}`;
  await writeFile(path.join(dir, filename), buf);

  return { ok: true, url: `/uploads/designs/${filename}` };
}
