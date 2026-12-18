import path from "path";

/** 10 MiB */
export const DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export function getMaxUploadBytes(): number {
  const raw = process.env.MAX_UPLOAD_BYTES;
  if (!raw) return DEFAULT_MAX_UPLOAD_BYTES;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : DEFAULT_MAX_UPLOAD_BYTES;
}

export function getStorageLocalRoot(): string {
  const configured = process.env.STORAGE_LOCAL_ROOT;
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.resolve(process.cwd(), configured);
  }
  return path.resolve(process.cwd(), ".data", "uploads");
}

export function getStorageProviderName(): "local" {
  const name = process.env.STORAGE_PROVIDER ?? "local";
  if (name !== "local") {
    throw new Error(
      `Unsupported STORAGE_PROVIDER "${name}". Only "local" is implemented.`,
    );
  }
  return "local";
}

export function getVisionApiUrl(): string {
  return process.env.VISION_API_URL ?? "http://localhost:8000";
}
