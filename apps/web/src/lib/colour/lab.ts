/** Derive CIE LCh from CIELAB (same conventions as vision convert). */

export function chromaFromLab(a: number, b: number): number {
  return Math.hypot(a, b);
}

export function hueFromLab(a: number, b: number): number {
  const h = (Math.atan2(b, a) * 180) / Math.PI;
  return ((h % 360) + 360) % 360;
}

export function deriveLch(L: number, a: number, b: number): {
  L: number;
  a: number;
  b: number;
  C: number;
  h: number;
} {
  return { L, a, b, C: chromaFromLab(a, b), h: hueFromLab(a, b) };
}
