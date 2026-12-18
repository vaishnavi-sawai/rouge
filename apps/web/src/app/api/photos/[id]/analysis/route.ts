import { NextResponse } from "next/server";
import type { FaceAnalysisResponse } from "@rouge/shared-types";
import { prisma } from "@/lib/db";
import { getVisionApiUrl } from "@/lib/config";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function mapPrismaAnalysis(
  row: {
    id: string;
    photoId: string;
    detectionConfidence: number;
    landmarks: unknown;
    regions: unknown;
    warnings: unknown;
    imageWidth: number;
    imageHeight: number;
    createdAt: Date;
  },
): FaceAnalysisResponse {
  return {
    id: row.id,
    photoId: row.photoId,
    detectionConfidence: row.detectionConfidence,
    landmarks: row.landmarks as FaceAnalysisResponse["landmarks"],
    regions: row.regions as FaceAnalysisResponse["regions"],
    warnings: row.warnings as string[],
    imageWidth: row.imageWidth,
    imageHeight: row.imageHeight,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const local = await prisma.faceAnalysis.findUnique({ where: { photoId: id } });
  if (local) {
    return NextResponse.json(mapPrismaAnalysis(local));
  }

  try {
    const visionResponse = await fetch(`${getVisionApiUrl()}/analyses/${id}`);
    if (visionResponse.status === 404) {
      return NextResponse.json({ error: "Analysis not found" }, { status: 404 });
    }
    const payload = await visionResponse.json();
    if (!visionResponse.ok) {
      return NextResponse.json(
        { error: payload.detail ?? "Failed to load analysis" },
        { status: visionResponse.status },
      );
    }
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Load analysis failed", error);
    return NextResponse.json(
      { error: "Failed to load analysis" },
      { status: 500 },
    );
  }
}
