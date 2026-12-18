import { NextResponse } from "next/server";
import type { CreateProductRequest } from "@rouge/shared-types";
import {
  MeasurementMethod,
  ProductCategory,
  ProductFinish,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { deriveLch } from "@/lib/colour/lab";
import {
  productInclude,
  serializeProduct,
} from "@/lib/products/serialize";

export const runtime = "nodejs";

const CATEGORIES = new Set<string>(Object.values(ProductCategory));
const FINISHES = new Set<string>(Object.values(ProductFinish));
const METHODS = new Set<string>(Object.values(MeasurementMethod));

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export async function GET() {
  const products = await prisma.product.findMany({
    include: productInclude,
    orderBy: [{ brand: { name: "asc" } }, { name: "asc" }],
  });
  return NextResponse.json(products.map(serializeProduct));
}

export async function POST(request: Request) {
  let body: CreateProductRequest;
  try {
    body = (await request.json()) as CreateProductRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const brandName = body.brandName?.trim();
  const productName = body.productName?.trim();
  const shadeName = body.shadeName?.trim();

  if (!brandName || !productName || !shadeName) {
    return NextResponse.json(
      { error: "brandName, productName, and shadeName are required" },
      { status: 400 },
    );
  }
  if (!CATEGORIES.has(body.category)) {
    return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }
  if (!FINISHES.has(body.finish)) {
    return NextResponse.json({ error: "Invalid finish" }, { status: 400 });
  }
  if (!METHODS.has(body.measurementMethod)) {
    return NextResponse.json(
      { error: "Invalid measurementMethod" },
      { status: 400 },
    );
  }
  if (
    !isFiniteNumber(body.L) ||
    !isFiniteNumber(body.a) ||
    !isFiniteNumber(body.b)
  ) {
    return NextResponse.json(
      { error: "L, a, and b must be finite numbers" },
      { status: 400 },
    );
  }

  const lch = deriveLch(body.L, body.a, body.b);

  try {
    const brand = await prisma.brand.upsert({
      where: { name: brandName },
      create: { name: brandName },
      update: {},
    });

    const product = await prisma.product.upsert({
      where: {
        brandId_name: { brandId: brand.id, name: productName },
      },
      create: {
        brandId: brand.id,
        name: productName,
        category: body.category,
        finish: body.finish,
      },
      update: {
        category: body.category,
        finish: body.finish,
      },
    });

    const shade = await prisma.shade.upsert({
      where: {
        productId_name: { productId: product.id, name: shadeName },
      },
      create: {
        productId: product.id,
        name: shadeName,
        colour: {
          create: {
            L: lch.L,
            a: lch.a,
            b: lch.b,
            C: lch.C,
            h: lch.h,
            measurementMethod: body.measurementMethod,
            notes: body.colourNotes ?? null,
          },
        },
      },
      update: {
        colour: {
          upsert: {
            create: {
              L: lch.L,
              a: lch.a,
              b: lch.b,
              C: lch.C,
              h: lch.h,
              measurementMethod: body.measurementMethod,
              notes: body.colourNotes ?? null,
            },
            update: {
              L: lch.L,
              a: lch.a,
              b: lch.b,
              C: lch.C,
              h: lch.h,
              measurementMethod: body.measurementMethod,
              notes: body.colourNotes ?? null,
            },
          },
        },
      },
    });

    const full = await prisma.product.findUniqueOrThrow({
      where: { id: product.id },
      include: productInclude,
    });

    return NextResponse.json(
      { product: serializeProduct(full), shadeId: shade.id },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create product failed", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 },
    );
  }
}
