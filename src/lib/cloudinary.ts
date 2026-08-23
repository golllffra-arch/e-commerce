import { v2 as cloudinary } from "cloudinary";

const cloudinaryConfigured = cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a product image to Cloudinary.
 * Returns { ok: true, url } or { ok: false, error }.
 * Uses a folder prefix so Vercel can purge old files if needed.
 */
export async function uploadProductImage(file: File): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!process.env.CLOUDINARY_CLOUD_NAME) return { ok: false, error: "Cloudinary is not configured" };

  const ALLOWED: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
  };
  if (!ALLOWED[file.type]) {
    return { ok: false, error: "Only JPG, PNG or WEBP images are allowed" };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: "Image must be 5 MB or smaller" };
  }

  const b64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  const result = await cloudinary.uploader.upload(`data:${file.type};base64,${b64}`, {
    folder: "dashain-tees/products",
    // transformation: [{ width: 1200, crop: "limit", quality: "auto", fetch_format: "auto" }],
  });
  return { ok: true, url: result.secure_url };
}

/**
 * Derive the "public ID" from a Cloudinary secure_url so we can delete it later.
 * Cloudinary URLs look like:
 *   .../image/upload/v1234567890/folder/filename.ext
 * or with transformations: .../image/upload/c_limit,w_1200,q_auto,f_auto/folder/filename.ext
 */
export function cloudinaryPublicId(url: string): string | null {
  // Match the file name after the last /image/upload/.../v.../
  const m = url.match(/\/image\/upload(?:\/v\d+)?\/(.+)$/);
  return m ? m[1] : null;
}

/**
 * Delete a Cloudinary image by its secure_url.
 */
export async function deleteCloudinaryImage(url: string): Promise<void> {
  const publicId = cloudinaryPublicId(url);
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId);
}