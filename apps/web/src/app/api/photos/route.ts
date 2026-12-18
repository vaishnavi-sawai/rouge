import { NextResponse } from "next/server";
import type { PhotoUploadResponse } from "@rouge/shared-types";
import { prisma } from "@/lib/db";
import { getStorageProvider } from "@/lib/storage";
import { UploadValidationError } from "@/lib/images/validate";
import { toPhotoResponse, uploadPhoto } from "@/lib/photos/upload";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Expected multipart field \"file\"" },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { photo, url } = await uploadPhoto(
      {
        buffer,
        originalName: file.name,
        declaredMimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
      },
      {
        storage: getStorageProvider(),
        db: prisma,
      },
    );

    const body: PhotoUploadResponse = {
      id: photo.id,
      photo: toPhotoResponse(photo, url),
    };

    return NextResponse.json(body, { status: 201 });
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }

    console.error("Photo upload failed", error);
    return NextResponse.json(
      { error: "Failed to upload photo" },
      { status: 500 },
    );
  }
}
