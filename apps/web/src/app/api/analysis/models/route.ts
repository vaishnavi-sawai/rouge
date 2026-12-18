import { NextResponse } from "next/server";
import type {
  ModelsAnalysisResponse,
  ModelSummary,
  RepresentativeColour,
} from "@rouge/shared-types";
import { prisma } from "@/lib/db";
import { getVisionApiUrl } from "@/lib/config";
import {
  buildRatedAnalysisPoints,
  extractSkinLab,
  toVisionCorrelationPoints,
} from "@/lib/analysis/buildPoints";
import {
  productInclude,
  serializeProduct,
} from "@/lib/products/serialize";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const profileId = searchParams.get("profileId");
  if (!profileId) {
    return NextResponse.json(
      { error: "profileId query param is required" },
      { status: 400 },
    );
  }

  const profile = await prisma.personalColourProfile.findUnique({
    where: { id: profileId },
  });
  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const skin = extractSkinLab(
    profile.representatives as unknown as Record<string, RepresentativeColour>,
  );
  if (!skin) {
    return NextResponse.json(
      { error: "Profile has no usable skin representative" },
      { status: 400 },
    );
  }

  const products = (
    await prisma.product.findMany({ include: productInclude })
  ).map(serializeProduct);

  try {
    const points = await buildRatedAnalysisPoints(products, skin);
    const predictRes = await fetch(`${getVisionApiUrl()}/analyze/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: toVisionCorrelationPoints(points) }),
    });
    const payload = await predictRes.json();
    if (!predictRes.ok) {
      return NextResponse.json(
        {
          error: payload.detail ?? payload.error ?? "Model fit failed",
        },
        { status: predictRes.status },
      );
    }

    const response: ModelsAnalysisResponse = {
      profileId: profile.id,
      photoId: profile.photoId,
      n: payload.n,
      models: payload.models as ModelSummary[],
      warnings: payload.warnings ?? [],
    };
    return NextResponse.json(response);
  } catch (error) {
    console.error("Models analysis failed", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Models analysis failed",
      },
      { status: 500 },
    );
  }
}
