import type { FaceRegionName } from "@rouge/shared-types";

export const REGION_FILL: Record<FaceRegionName, string> = {
  left_cheek: "rgba(220, 80, 100, 0.38)",
  right_cheek: "rgba(230, 130, 60, 0.38)",
  forehead: "rgba(220, 180, 50, 0.38)",
  jaw: "rgba(60, 170, 160, 0.38)",
  neck: "rgba(50, 130, 210, 0.38)",
  left_eye: "rgba(120, 90, 210, 0.45)",
  right_eye: "rgba(140, 140, 160, 0.45)",
  upper_lip: "rgba(210, 70, 180, 0.42)",
  lower_lip: "rgba(70, 180, 110, 0.42)",
  hair: "rgba(110, 70, 35, 0.4)",
};

export const REGION_STROKE: Record<FaceRegionName, string> = {
  left_cheek: "#c04058",
  right_cheek: "#c86828",
  forehead: "#b08e18",
  jaw: "#2a8a82",
  neck: "#2868b0",
  left_eye: "#5a48a8",
  right_eye: "#666678",
  upper_lip: "#a03890",
  lower_lip: "#2e8a52",
  hair: "#6a4420",
};

export const ALL_REGION_NAMES = Object.keys(REGION_FILL) as FaceRegionName[];

export function formatRegionLabel(name: string): string {
  return name.replaceAll("_", " ");
}

export function fmt(n: number | undefined | null, digits = 2): string {
  if (n == null || Number.isNaN(n)) return "—";
  return n.toFixed(digits);
}

export function rgbCss(rgb: number[] | undefined): string {
  if (!rgb || rgb.length < 3) return "#ccc";
  const [r, g, b] = rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))));
  return `rgb(${r}, ${g}, ${b})`;
}
