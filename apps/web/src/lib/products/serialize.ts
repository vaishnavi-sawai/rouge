import type {
  BrandResponse,
  ProductResponse,
  ShadeColourResponse,
  ShadeRatingResponse,
  ShadeResponse,
} from "@rouge/shared-types";
import type {
  Brand,
  Product,
  Shade,
  ShadeColour,
  ShadeRating,
} from "@prisma/client";

type ShadeWithRelations = Shade & {
  colour: ShadeColour | null;
  rating: ShadeRating | null;
};

type ProductWithRelations = Product & {
  brand: Brand;
  shades: ShadeWithRelations[];
};

export function serializeBrand(brand: Brand): BrandResponse {
  return {
    id: brand.id,
    name: brand.name,
    createdAt: brand.createdAt.toISOString(),
  };
}

export function serializeColour(colour: ShadeColour): ShadeColourResponse {
  return {
    id: colour.id,
    shadeId: colour.shadeId,
    L: colour.L,
    a: colour.a,
    b: colour.b,
    C: colour.C,
    h: colour.h,
    measurementMethod: colour.measurementMethod,
    notes: colour.notes,
    createdAt: colour.createdAt.toISOString(),
  };
}

export function serializeRating(rating: ShadeRating): ShadeRatingResponse {
  return {
    id: rating.id,
    shadeId: rating.shadeId,
    lookRating: rating.lookRating,
    wouldBuyAgain: rating.wouldBuyAgain,
    wearFrequency: rating.wearFrequency,
    notes: rating.notes,
    createdAt: rating.createdAt.toISOString(),
    updatedAt: rating.updatedAt.toISOString(),
  };
}

export function serializeShade(shade: ShadeWithRelations): ShadeResponse {
  return {
    id: shade.id,
    productId: shade.productId,
    name: shade.name,
    colour: shade.colour ? serializeColour(shade.colour) : null,
    rating: shade.rating ? serializeRating(shade.rating) : null,
    createdAt: shade.createdAt.toISOString(),
  };
}

export function serializeProduct(
  product: ProductWithRelations,
): ProductResponse {
  return {
    id: product.id,
    brandId: product.brandId,
    brandName: product.brand.name,
    name: product.name,
    category: product.category,
    finish: product.finish,
    shades: product.shades.map(serializeShade),
    createdAt: product.createdAt.toISOString(),
  };
}

export const productInclude = {
  brand: true,
  shades: {
    include: { colour: true, rating: true },
    orderBy: { name: "asc" as const },
  },
} as const;
