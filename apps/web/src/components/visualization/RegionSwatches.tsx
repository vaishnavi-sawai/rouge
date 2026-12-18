"use client";

import type { CSSProperties } from "react";
import type {
  ColourAnalysisResponse,
  DerivedRegionColourMeasurements,
  RawRegionColourMeasurements,
} from "@rouge/shared-types";
import { fmt, formatRegionLabel, rgbCss } from "@/lib/visualization/regions";

type Props = {
  colours: ColourAnalysisResponse;
  enabled: Record<string, boolean>;
  selected: string | null;
  onSelect: (name: string | null) => void;
};

export function RegionSwatches({ colours, enabled, selected, onSelect }: Props) {
  const raw = new Map(colours.rawMeasurements.map((r) => [r.name, r] as const));

  const rows = colours.derivedMeasurements.filter(
    (r) => enabled[r.name] !== false && r.sampleCount > 0,
  );

  return (
    <section>
      <h2 style={h2}>Region colour swatches</h2>
      <p style={caption}>
        Swatch fill = median sRGB of in-mask pixels (raw measurement). Values
        shown are median CIELAB / LCh (derived). Illuminant CIE D65.
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
          gap: "0.75rem",
        }}
      >
        {rows.map((row) => {
          const rawRow = raw.get(row.name) as RawRegionColourMeasurements | undefined;
          const isSelected = selected === row.name;
          return (
            <button
              key={row.name}
              type="button"
              onClick={() => onSelect(isSelected ? null : row.name)}
              style={{
                ...card,
                outline: isSelected ? "2px solid #111" : "1px solid #ccc",
                textAlign: "left",
                cursor: "pointer",
                background: "#fff",
              }}
              title={`${formatRegionLabel(row.name)} — click to select`}
            >
              <div
                style={{
                  height: 56,
                  background: rgbCss(rawRow?.rgbMedian),
                  border: "1px solid #999",
                  borderRadius: 2,
                }}
              />
              <div style={{ marginTop: 6, fontWeight: 600, fontSize: "0.85rem" }}>
                {formatRegionLabel(row.name)}
              </div>
              <SwatchNumbers row={row} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SwatchNumbers({ row }: { row: DerivedRegionColourMeasurements }) {
  return (
    <div style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.72rem", marginTop: 4, color: "#333" }}>
      <div>L* {fmt(row.medianL)}</div>
      <div>a* {fmt(row.medianA)} &nbsp; b* {fmt(row.medianB)}</div>
      <div>C* {fmt(row.chroma)} &nbsp; h° {fmt(row.hue)}</div>
    </div>
  );
}

const h2: CSSProperties = { fontSize: "1.15rem", margin: "0 0 0.35rem", fontWeight: 600 };
const caption: CSSProperties = { margin: "0 0 0.75rem", color: "#555", fontSize: "0.9rem" };
const card: CSSProperties = { padding: "0.5rem", borderRadius: 4 };
