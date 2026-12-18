import { mkdtemp, rm } from "fs/promises";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { LocalStorageProvider } from "@/lib/storage/local";
import { uploadPhoto } from "@/lib/photos/upload";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

async function isPostgresReachable(): Promise<boolean> {
  const client = new PrismaClient();
  try {
    await client.$connect();
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  } finally {
    await client.$disconnect().catch(() => undefined);
  }
}

const postgresReady = await isPostgresReachable();
const describeDb = postgresReady ? describe : describe.skip;

describeDb("photo database persistence (postgres)", () => {
  const prisma = new PrismaClient();
  let tmpDir: string;
  let storage: LocalStorageProvider;
  const createdIds: string[] = [];

  beforeAll(async () => {
    await prisma.$connect();
    tmpDir = await mkdtemp(path.join(os.tmpdir(), "rouge-upload-db-"));
    storage = new LocalStorageProvider(tmpDir);
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.photo.deleteMany({ where: { id: { in: createdIds } } });
    }
    await prisma.$disconnect().catch(() => undefined);
    if (tmpDir) {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  it("writes a Photo row that can be read back from PostgreSQL", async () => {
    const result = await uploadPhoto(
      {
        buffer: PNG_1X1,
        originalName: "db-persist.png",
        declaredMimeType: "image/png",
        sizeBytes: PNG_1X1.length,
      },
      { storage, db: prisma },
    );

    createdIds.push(result.photo.id);

    const row = await prisma.photo.findUnique({
      where: { id: result.photo.id },
    });

    expect(row).not.toBeNull();
    expect(row?.originalName).toBe("db-persist.png");
    expect(row?.mimeType).toBe("image/png");
    expect(row?.width).toBe(1);
    expect(row?.height).toBe(1);
    expect(row?.storageProvider).toBe("local");
    expect(row?.storageKey).toBe(result.photo.storageKey);
  });
});
