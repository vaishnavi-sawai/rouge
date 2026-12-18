import imageSize from "image-size";
import { UploadValidationError } from "@/lib/images/validate";

export interface ImageDimensions {
  width: number;
  height: number;
}

export function extractImageDimensions(buffer: Buffer): ImageDimensions {
  try {
    const result = imageSize(buffer);
    if (!result.width || !result.height) {
      throw new Error("Missing dimensions");
    }
    return { width: result.width, height: result.height };
  } catch {
    throw new UploadValidationError("Unable to read image dimensions");
  }
}
