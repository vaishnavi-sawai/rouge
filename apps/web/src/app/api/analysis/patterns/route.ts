import { NextResponse } from "next/server";
import type {
  CorrelationStat,
  PatternsAnalysisResponse,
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
    const warnings: string[] = [];

    let correlations: CorrelationStat[] = [];
    if (points.length > 0) {
      const corrRes = await fetch(`${getVisionApiUrl()}/analyze/correlations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ points: toVisionCorrelationPoints(points) }),
      });
      const corrPayload = await corrRes.json();
      if (!corrRes.ok) {
        return NextResponse.json(
          {
            error:
              corrPayload.detail ??
              corrPayload.error ??
              "Correlation analysis failed",
          },
          { status: corrRes.status },
        );
      }
      correlations = corrPayload.correlations;
      if (Array.isArray(corrPayload.warnings)) {
        warnings.push(...corrPayload.warnings);
      }
    } else {
      warnings.push("No rated shades with colours yet.");
    }

    const response: PatternsAnalysisResponse = {
      profileId: profile.id,
      photoId: profile.photoId,
      skin,
      n: points.length,
      points,
      correlations,
      warnings,
    };
    return NextResponse.json(response);
  } catch (error) {
    console.error("Patterns analysis failed", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Patterns analysis failed",
      },
      { status: 500 },
    );
  }
}
