import {
  ALLOWED_IMAGE_MIME_TYPES,
  getMaxUploadBytes,
  type AllowedImageMimeType,
} from "@/lib/config";

export class UploadValidationError extends Error {
  constructor(
    message: string,
    readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = "UploadValidationError";
  }
}

const MIME_BY_SIGNATURE: Array<{
  mime: AllowedImageMimeType;
  match: (buf: Buffer) => boolean;
}> = [
  {
    mime: "image/jpeg",
    match: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  {
    mime: "image/png",
    match: (buf) =>
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a,
  },
  {
    mime: "image/webp",
    match: (buf) =>
      buf.length >= 12 &&
      buf.toString("ascii", 0, 4) === "RIFF" &&
      buf.toString("ascii", 8, 12) === "WEBP",
  },
];

export function detectImageMimeType(buffer: Buffer): AllowedImageMimeType | null {
  for (const entry of MIME_BY_SIGNATURE) {
    if (entry.match(buffer)) return entry.mime;
  }
  return null;
}

export function assertValidUpload(input: {
  buffer: Buffer;
  declaredMimeType: string;
  sizeBytes: number;
  maxBytes?: number;
}): AllowedImageMimeType {
  const maxBytes = input.maxBytes ?? getMaxUploadBytes();

  if (input.sizeBytes <= 0 || input.buffer.length <= 0) {
    throw new UploadValidationError("Empty file is not allowed");
  }

  if (input.sizeBytes > maxBytes || input.buffer.length > maxBytes) {
    throw new UploadValidationError(
      `File exceeds maximum size of ${maxBytes} bytes`,
      413,
    );
  }

  const declared = input.declaredMimeType.toLowerCase();
  if (
    !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(declared)
  ) {
    throw new UploadValidationError(
      `Unsupported MIME type "${input.declaredMimeType}". Allowed: JPEG, PNG, WebP`,
    );
  }

  const detected = detectImageMimeType(input.buffer);
  if (!detected) {
    throw new UploadValidationError(
      "File content is not a valid JPEG, PNG, or WebP image",
    );
  }

  if (detected !== declared) {
    throw new UploadValidationError(
      `Declared MIME type "${declared}" does not match file contents (${detected})`,
    );
  }

  return detected;
}
