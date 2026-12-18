import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  productInclude,
  serializeProduct,
} from "@/lib/products/serialize";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: productInclude,
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json(serializeProduct(product));
}
