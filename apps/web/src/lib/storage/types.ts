export interface StoredObject {
  key: string;
  /** Absolute or app-relative URL usable for retrieval/preview. */
  url: string;
}

/**
 * Replaceable storage backend. Local filesystem for development;
 * an S3 (or similar) provider can implement the same contract later.
 */
export interface StorageProvider {
  readonly name: string;
  put(
    key: string,
    data: Buffer,
    contentType: string,
  ): Promise<StoredObject>;
  get(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  getPublicUrl(key: string): string;
}
