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

    const visionResponse = await fetch(`${getVisionApiUrl()}/analyze/colour`, {
      method: "POST",
      body: form,
    });

    const payload = await visionResponse.json();
    if (!visionResponse.ok) {
      return NextResponse.json(
        {
          error:
            payload.detail ?? payload.error ?? "Colour analysis failed",
        },
        { status: visionResponse.status },
      );
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Colour analysis failed", error);
    return NextResponse.json(
      { error: "Failed to extract colours" },
      { status: 500 },
    );
  }
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const local = await prisma.colourAnalysis.findFirst({
    where: { photoId: id },
    orderBy: { createdAt: "desc" },
  });

  if (local) {
    return NextResponse.json({
      id: local.id,
      photoId: local.photoId,
      faceAnalysisId: local.faceAnalysisId,
      version: local.version,
      assumptions: local.assumptions,
      rawMeasurements: local.rawMeasurements,
      derivedMeasurements: local.derivedMeasurements,
      warnings: local.warnings,
      createdAt: local.createdAt.toISOString(),
    });
  }

  try {
    const visionResponse = await fetch(`${getVisionApiUrl()}/colours/${id}`);
    if (visionResponse.status === 404) {
      return NextResponse.json(
        { error: "Colour analysis not found" },
        { status: 404 },
      );
    }
    const payload = await visionResponse.json();
    if (!visionResponse.ok) {
      return NextResponse.json(
        { error: payload.detail ?? "Failed to load colour analysis" },
        { status: visionResponse.status },
      );
    }
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Load colour analysis failed", error);
    return NextResponse.json(
      { error: "Failed to load colour analysis" },
      { status: 500 },
    );
  }
}
