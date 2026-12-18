import { getStorageLocalRoot, getStorageProviderName } from "@/lib/config";
import { LocalStorageProvider } from "@/lib/storage/local";
import type { StorageProvider } from "@/lib/storage/types";

let cached: StorageProvider | undefined;

export function createStorageProvider(): StorageProvider {
  getStorageProviderName();
  return new LocalStorageProvider(getStorageLocalRoot());
}

export function getStorageProvider(): StorageProvider {
  if (!cached) {
    cached = createStorageProvider();
  }
  return cached;
}

/** Test helper to reset the singleton. */
export function resetStorageProvider(): void {
  cached = undefined;
}
