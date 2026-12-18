import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStorageProvider } from "@/lib/storage";
import { getVisionApiUrl } from "@/lib/config";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const photo = await prisma.photo.findUnique({ where: { id } });

  if (!photo) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  try {
    const storage = getStorageProvider();
    const bytes = await storage.get(photo.storageKey);

    const form = new FormData();
    form.append("photoId", photo.id);
    form.append(
      "file",
      new Blob([new Uint8Array(bytes)], { type: photo.mimeType }),
      photo.originalName,
    );

    const visionResponse = await fetch(`${getVisionApiUrl()}/analyze/face`, {
      method: "POST",
      body: form,
    });

    const payload = await visionResponse.json();
    if (!visionResponse.ok) {
      return NextResponse.json(
        { error: payload.detail ?? payload.error ?? "Vision analysis failed" },
        { status: visionResponse.status },
      );
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Analyze photo failed", error);
    return NextResponse.json(
      { error: "Failed to analyze photo" },
      { status: 500 },
    );
  }
}
