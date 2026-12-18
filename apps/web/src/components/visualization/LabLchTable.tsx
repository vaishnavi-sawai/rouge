"use client";

import type { CSSProperties } from "react";
import type { ColourAnalysisResponse } from "@rouge/shared-types";
import { fmt, formatRegionLabel } from "@/lib/visualization/regions";

type Props = {
  colours: ColourAnalysisResponse;
  enabled: Record<string, boolean>;
  selected: string | null;
  onSelect: (name: string | null) => void;
};

export function LabLchTable({ colours, enabled, selected, onSelect }: Props) {
  const rows = colours.derivedMeasurements.filter((r) => enabled[r.name] !== false);

  return (
    <section>
      <h2 style={h2}>Numerical CIELAB / LCh values</h2>
      <p style={caption}>
        Median statistics per facial region. Space: CIE 1976 L*a*b* / CIE LCh;
        illuminant D65; 2° observer. Exact values shown to 2 decimal places.
      </p>
      <div style={{ overflowX: "auto" }}>
        <table style={table}>
          <thead>
            <tr>
              {[
                "region",
                "n",
                "median L*",
                "median a*",
                "median b*",
                "C*",
                "h°",
                "mean L*",
                "mean a*",
                "mean b*",
                "σL*",
                "σa*",
                "σb*",
              ].map((h) => (
                <th key={h} style={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const active = selected === row.name;
              return (
                <tr
                  key={row.name}
                  onClick={() => onSelect(active ? null : row.name)}
                  style={{
                    background: active ? "#f0f4ff" : undefined,
                    cursor: "pointer",
                  }}
                  title="Click to select region"
                >
                  <td style={td}>{formatRegionLabel(row.name)}</td>
                  <td style={td}>{row.sampleCount}</td>
                  <td style={tdMono}>{fmt(row.medianL)}</td>
                  <td style={tdMono}>{fmt(row.medianA)}</td>
                  <td style={tdMono}>{fmt(row.medianB)}</td>
                  <td style={tdMono}>{fmt(row.chroma)}</td>
                  <td style={tdMono}>{fmt(row.hue)}</td>
                  <td style={tdMono}>{fmt(row.meanL)}</td>
                  <td style={tdMono}>{fmt(row.meanA)}</td>
                  <td style={tdMono}>{fmt(row.meanB)}</td>
                  <td style={tdMono}>{fmt(row.stdL)}</td>
                  <td style={tdMono}>{fmt(row.stdA)}</td>
                  <td style={tdMono}>{fmt(row.stdB)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const h2: CSSProperties = { fontSize: "1.15rem", margin: "0 0 0.35rem", fontWeight: 600 };
const caption: CSSProperties = { margin: "0 0 0.75rem", color: "#555", fontSize: "0.9rem" };
const table: CSSProperties = { borderCollapse: "collapse", width: "100%", fontSize: "0.82rem" };
const th: CSSProperties = {
  textAlign: "left",
  borderBottom: "1px solid #bbb",
  padding: "0.35rem 0.45rem",
  whiteSpace: "nowrap",
};
const td: CSSProperties = { padding: "0.35rem 0.45rem", borderBottom: "1px solid #eee" };
const tdMono: CSSProperties = {
  ...td,
  fontFamily: "ui-monospace, monospace",
};
