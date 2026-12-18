import type {
  PatternPoint,
  ProductResponse,
  RepresentativeColour,
} from "@rouge/shared-types";
import { getVisionApiUrl } from "@/lib/config";

export type AnalysisPoint = {
  shadeId: string;
  brandName: string;
  productName: string;
  shadeName: string;
  category: PatternPoint["category"];
  finish: PatternPoint["finish"];
  L: number;
  a: number;
  b: number;
  C: number;
  h: number;
  lookRating: number;
  wouldBuyAgain: boolean;
  wearFrequency: PatternPoint["wearFrequency"];
  deltaL: number;
  deltaC: number;
  deltaH: number;
  deltaE2000: number;
  contrast: number;
};

export function extractSkinLab(
  representatives: Record<string, RepresentativeColour>,
): { L: number; a: number; b: number; C: number; h: number } | null {
  const skin = representatives.skin;
  if (
    !skin ||
    ![skin.L, skin.a, skin.b, skin.C, skin.h].every((v) => Number.isFinite(v))
  ) {
    return null;
  }
  return { L: skin.L, a: skin.a, b: skin.b, C: skin.C, h: skin.h };
}

export async function buildRatedAnalysisPoints(
  products: ProductResponse[],
  skin: { L: number; a: number; b: number },
): Promise<AnalysisPoint[]> {
  const rated = products.flatMap((p) =>
    p.shades
      .filter((s) => s.colour && s.rating)
      .map((s) => ({
        product: p,
        shade: s,
        colour: s.colour!,
        rating: s.rating!,
      })),
  );

  if (rated.length === 0) {
    return [];
  }

  const visionRes = await fetch(`${getVisionApiUrl()}/analyze/product-skin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      skin,
      products: rated.map((r) => ({
        shadeId: r.shade.id,
        L: r.colour.L,
        a: r.colour.a,
        b: r.colour.b,
      })),
    }),
  });

  if (!visionRes.ok) {
    const payload = await visionRes.json().catch(() => ({}));
    throw new Error(
      payload.detail ?? payload.error ?? "Product–skin analysis failed",
    );
  }

  const { deltas } = (await visionRes.json()) as {
    deltas: Array<{
      shadeId: string;
      deltaL: number;
      deltaC: number;
      deltaH: number;
      deltaE2000: number;
      contrast: number;
    }>;
  };

  const byId = new Map(deltas.map((d) => [d.shadeId, d]));

  return rated.map((r) => {
    const d = byId.get(r.shade.id);
    if (!d) {
      throw new Error(`Missing deltas for shade ${r.shade.id}`);
    }
    return {
      shadeId: r.shade.id,
      brandName: r.product.brandName,
      productName: r.product.name,
      shadeName: r.shade.name,
      category: r.product.category,
      finish: r.product.finish,
      L: r.colour.L,
      a: r.colour.a,
      b: r.colour.b,
      C: r.colour.C,
      h: r.colour.h,
      lookRating: r.rating.lookRating,
      wouldBuyAgain: r.rating.wouldBuyAgain,
      wearFrequency: r.rating.wearFrequency,
      deltaL: d.deltaL,
      deltaC: d.deltaC,
      deltaH: d.deltaH,
      deltaE2000: d.deltaE2000,
      contrast: d.contrast,
    };
  });
}

export function toVisionCorrelationPoints(points: AnalysisPoint[]) {
  return points.map((p) => ({
    shadeId: p.shadeId,
    lookRating: p.lookRating,
    h: p.h,
    C: p.C,
    deltaL: p.deltaL,
    deltaC: p.deltaC,
    deltaH: p.deltaH,
    deltaE2000: p.deltaE2000,
    contrast: p.contrast,
    category: p.category,
    finish: p.finish,
  }));
}
