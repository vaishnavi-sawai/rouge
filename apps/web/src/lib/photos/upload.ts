import { randomUUID } from "crypto";
import path from "path";
import type { Photo, PrismaClient } from "@prisma/client";
import type { StorageProvider } from "@/lib/storage/types";
import { assertValidUpload } from "@/lib/images/validate";
import { extractImageDimensions } from "@/lib/images/dimensions";

export interface UploadPhotoInput {
  buffer: Buffer;
  originalName: string;
  declaredMimeType: string;
  sizeBytes: number;
}

export interface UploadPhotoResult {
  photo: Photo;
  url: string;
}

function extensionForMime(mime: string): string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "bin";
  }
}

export async function uploadPhoto(
  input: UploadPhotoInput,
  deps: { storage: StorageProvider; db: PrismaClient },
): Promise<UploadPhotoResult> {
  const mimeType = assertValidUpload({
    buffer: input.buffer,
    declaredMimeType: input.declaredMimeType,
    sizeBytes: input.sizeBytes,
  });

  const { width, height } = extractImageDimensions(input.buffer);
  const id = randomUUID();
  const ext = extensionForMime(mimeType);
  const storageKey = path.posix.join(
    new Date().toISOString().slice(0, 10),
    `${id}.${ext}`,
  );

  const stored = await deps.storage.put(storageKey, input.buffer, mimeType);

  try {
    const photo = await deps.db.photo.create({
      data: {
        id,
        originalName: input.originalName || `upload.${ext}`,
        mimeType,
        sizeBytes: input.buffer.length,
        width,
        height,
        storageKey: stored.key,
        storageProvider: deps.storage.name,
      },
    });

    return { photo, url: stored.url };
  } catch (error) {
    await deps.storage.delete(stored.key).catch(() => undefined);
    throw error;
  }
}

export function toPhotoResponse(photo: Photo, url: string) {
  return {
    id: photo.id,
    originalName: photo.originalName,
    mimeType: photo.mimeType as "image/jpeg" | "image/png" | "image/webp",
    sizeBytes: photo.sizeBytes,
    width: photo.width,
    height: photo.height,
    url,
    createdAt: photo.createdAt.toISOString(),
  };
}
