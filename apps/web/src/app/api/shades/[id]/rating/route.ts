import { NextResponse } from "next/server";
import type { UpsertShadeRatingRequest } from "@rouge/shared-types";
import { WearFrequency } from "@prisma/client";
import { prisma } from "@/lib/db";
import { serializeRating } from "@/lib/products/serialize";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const FREQUENCIES = new Set<string>(Object.values(WearFrequency));

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const rating = await prisma.shadeRating.findUnique({ where: { shadeId: id } });
  if (!rating) {
    return NextResponse.json({ error: "Rating not found" }, { status: 404 });
  }
  return NextResponse.json(serializeRating(rating));
}

export async function PUT(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const shade = await prisma.shade.findUnique({ where: { id } });
  if (!shade) {
    return NextResponse.json({ error: "Shade not found" }, { status: 404 });
  }

  let body: UpsertShadeRatingRequest;
  try {
    body = (await request.json()) as UpsertShadeRatingRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    !Number.isInteger(body.lookRating) ||
    body.lookRating < 1 ||
    body.lookRating > 10
  ) {
    return NextResponse.json(
      { error: "lookRating must be an integer from 1 to 10" },
      { status: 400 },
    );
  }
  if (typeof body.wouldBuyAgain !== "boolean") {
    return NextResponse.json(
      { error: "wouldBuyAgain must be boolean" },
      { status: 400 },
    );
  }
  if (!FREQUENCIES.has(body.wearFrequency)) {
    return NextResponse.json(
      { error: "Invalid wearFrequency" },
      { status: 400 },
    );
  }

  const rating = await prisma.shadeRating.upsert({
    where: { shadeId: id },
    create: {
      shadeId: id,
      lookRating: body.lookRating,
      wouldBuyAgain: body.wouldBuyAgain,
      wearFrequency: body.wearFrequency,
      notes: body.notes ?? null,
    },
    update: {
      lookRating: body.lookRating,
      wouldBuyAgain: body.wouldBuyAgain,
      wearFrequency: body.wearFrequency,
      notes: body.notes ?? null,
    },
  });

  return NextResponse.json(serializeRating(rating));
}
