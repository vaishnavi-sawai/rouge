import { mkdtemp, rm } from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Photo, PrismaClient } from "@prisma/client";
import { LocalStorageProvider } from "@/lib/storage/local";
import { uploadPhoto } from "@/lib/photos/upload";
import { UploadValidationError } from "@/lib/images/validate";
import { POST } from "@/app/api/photos/route";

/** 1×1 PNG */
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

function createMemoryDb() {
  const photos = new Map<string, Photo>();

  const db = {
    photo: {
      create: vi.fn(async ({ data }: { data: Omit<Photo, "createdAt" | "updatedAt"> & Partial<Photo> }) => {
        const now = new Date();
        const photo: Photo = {
          id: data.id,
          originalName: data.originalName,
          mimeType: data.mimeType,
          sizeBytes: data.sizeBytes,
          width: data.width,
          height: data.height,
          storageKey: data.storageKey,
          storageProvider: data.storageProvider ?? "local",
          createdAt: now,
          updatedAt: now,
        };
        photos.set(photo.id, photo);
        return photo;
      }),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        return photos.get(where.id) ?? null;
      }),
    },
  };

  return { db: db as unknown as PrismaClient, photos };
}

describe("photo upload", () => {
  let tmpDir: string;
  let storage: LocalStorageProvider;

  beforeEach(async () => {
    tmpDir = await mkdtemp(path.join(os.tmpdir(), "rouge-upload-"));
    storage = new LocalStorageProvider(tmpDir);
  });

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("accepts a valid PNG upload and returns a photo id", async () => {
    const { db } = createMemoryDb();

    const result = await uploadPhoto(
      {
        buffer: PNG_1X1,
        originalName: "pixel.png",
        declaredMimeType: "image/png",
        sizeBytes: PNG_1X1.length,
      },
      { storage, db },
    );

    expect(result.photo.id).toBeTruthy();
    expect(result.photo.mimeType).toBe("image/png");
    expect(result.photo.width).toBe(1);
    expect(result.photo.height).toBe(1);
    expect(result.url).toContain("/api/photos/file/");

    const stored = await storage.get(result.photo.storageKey);
    expect(stored.equals(PNG_1X1)).toBe(true);
  });

  it("rejects an invalid MIME type", async () => {
    const { db } = createMemoryDb();
    const text = Buffer.from("hello world");

    await expect(
      uploadPhoto(
        {
          buffer: text,
          originalName: "notes.txt",
          declaredMimeType: "text/plain",
          sizeBytes: text.length,
        },
        { storage, db },
      ),
    ).rejects.toBeInstanceOf(UploadValidationError);

    await expect(
      uploadPhoto(
        {
          buffer: text,
          originalName: "notes.txt",
          declaredMimeType: "text/plain",
          sizeBytes: text.length,
        },
        { storage, db },
      ),
    ).rejects.toThrow(/Unsupported MIME type/);
  });

  it("rejects an oversized file", async () => {
    const { db } = createMemoryDb();
    const previous = process.env.MAX_UPLOAD_BYTES;
    process.env.MAX_UPLOAD_BYTES = String(PNG_1X1.length - 1);

    try {
      await expect(
        uploadPhoto(
          {
            buffer: PNG_1X1,
            originalName: "pixel.png",
            declaredMimeType: "image/png",
            sizeBytes: PNG_1X1.length,
          },
          { storage, db },
        ),
      ).rejects.toMatchObject({
        name: "UploadValidationError",
        statusCode: 413,
      });
    } finally {
      if (previous === undefined) delete process.env.MAX_UPLOAD_BYTES;
      else process.env.MAX_UPLOAD_BYTES = previous;
    }
  });

  it("persists photo metadata through the database layer", async () => {
    const { db, photos } = createMemoryDb();

    const result = await uploadPhoto(
      {
        buffer: PNG_1X1,
        originalName: "persist.png",
        declaredMimeType: "image/png",
        sizeBytes: PNG_1X1.length,
      },
      { storage, db },
    );

    expect(db.photo.create).toHaveBeenCalledOnce();
    const saved = await db.photo.findUnique({ where: { id: result.photo.id } });
    expect(saved).not.toBeNull();
    expect(saved?.originalName).toBe("persist.png");
    expect(saved?.width).toBe(1);
    expect(saved?.height).toBe(1);
    expect(saved?.storageKey).toBe(result.photo.storageKey);
    expect(photos.get(result.photo.id)?.mimeType).toBe("image/png");
  });
});

describe("POST /api/photos", () => {
  it("returns 400 for invalid MIME via the HTTP handler", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File([Buffer.from("not-an-image")], "x.txt", { type: "text/plain" }),
    );

    const response = await POST(
      new Request("http://localhost/api/photos", {
        method: "POST",
        body: form,
      }),
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toMatch(/MIME type/i);
  });
});
