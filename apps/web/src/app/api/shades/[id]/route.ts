import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { serializeShade } from "@/lib/products/serialize";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const shade = await prisma.shade.findUnique({
    where: { id },
    include: {
      colour: true,
      rating: true,
      product: { include: { brand: true } },
    },
  });
  if (!shade) {
    return NextResponse.json({ error: "Shade not found" }, { status: 404 });
  }
  return NextResponse.json({
    ...serializeShade(shade),
    brandName: shade.product.brand.name,
    productName: shade.product.name,
    category: shade.product.category,
    finish: shade.product.finish,
    productId: shade.productId,
  });
}
