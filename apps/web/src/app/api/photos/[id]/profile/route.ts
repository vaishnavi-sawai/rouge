import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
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
    const form = new FormData();
    form.append("photoId", photo.id);

    const visionResponse = await fetch(`${getVisionApiUrl()}/analyze/profile`, {
      method: "POST",
      body: form,
    });
    const payload = await visionResponse.json();
    if (!visionResponse.ok) {
      return NextResponse.json(
        { error: payload.detail ?? payload.error ?? "Profile build failed" },
        { status: visionResponse.status },
      );
    }
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Profile build failed", error);
    return NextResponse.json({ error: "Failed to build profile" }, { status: 500 });
  }
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const local = await prisma.personalColourProfile.findFirst({
    where: { photoId: id },
    orderBy: { createdAt: "desc" },
  });

  if (local) {
    return NextResponse.json({
      id: local.id,
      photoId: local.photoId,
      colourAnalysisId: local.colourAnalysisId,
      version: local.version,
      representatives: local.representatives,
      relationships: local.relationships,
      featureVector: local.featureVector,
      featureRegistry: local.featureRegistry,
      warnings: local.warnings,
      createdAt: local.createdAt.toISOString(),
    });
  }

  try {
    const visionResponse = await fetch(`${getVisionApiUrl()}/profiles/${id}`);
    if (visionResponse.status === 404) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    const payload = await visionResponse.json();
    if (!visionResponse.ok) {
      return NextResponse.json(
        { error: payload.detail ?? "Failed to load profile" },
        { status: visionResponse.status },
      );
    }
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Load profile failed", error);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}
