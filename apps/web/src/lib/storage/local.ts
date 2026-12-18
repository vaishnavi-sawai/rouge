import { promises as fs } from "fs";
import path from "path";
import type { StorageProvider, StoredObject } from "./types";

export class LocalStorageProvider implements StorageProvider {
  readonly name = "local";

  constructor(private readonly rootDir: string) {}

  private resolvePath(key: string): string {
    const normalized = key.replace(/^\/+/, "").replace(/\.\./g, "");
    const full = path.resolve(this.rootDir, normalized);
    if (!full.startsWith(path.resolve(this.rootDir))) {
      throw new Error("Invalid storage key");
    }
    return full;
  }

  async put(
    key: string,
    data: Buffer,
    _contentType: string,
  ): Promise<StoredObject> {
    const fullPath = this.resolvePath(key);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, data);
    return { key, url: this.getPublicUrl(key) };
  }

  async get(key: string): Promise<Buffer> {
    return fs.readFile(this.resolvePath(key));
  }

  async delete(key: string): Promise<void> {
    try {
      await fs.unlink(this.resolvePath(key));
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err.code !== "ENOENT") throw error;
    }
  }

  getPublicUrl(key: string): string {
    const safe = key
      .split("/")
      .filter(Boolean)
      .map((part) => encodeURIComponent(part))
      .join("/");
    return `/api/photos/file/${safe}`;
  }
}
