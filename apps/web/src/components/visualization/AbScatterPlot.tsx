"use client";

import { useMemo, useState, type CSSProperties } from "react";
import type { ColourAnalysisResponse, FaceRegionName } from "@rouge/shared-types";
import {
  REGION_STROKE,
  fmt,
  formatRegionLabel,
} from "@/lib/visualization/regions";

type Props = {
  colours: ColourAnalysisResponse;
  enabled: Record<string, boolean>;
  selected: string | null;
  onSelect: (name: string | null) => void;
};

const SIZE = 360;
const PAD = 36;
const RANGE = 80; // a*, b* axis extent

export function AbScatterPlot({ colours, enabled, selected, onSelect }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);

  const points = useMemo(() => {
    return colours.derivedMeasurements
      .filter((r) => enabled[r.name] !== false && r.sampleCount > 0)
      .map((r) => ({
        name: r.name,
        a: r.medianA,
        b: r.medianB,
        L: r.medianL,
        C: r.chroma,
        h: r.hue,
      }));
  }, [colours, enabled]);

  function toXy(a: number, b: number): { x: number; y: number } {
    const x = PAD + ((a + RANGE) / (2 * RANGE)) * (SIZE - 2 * PAD);
    // b* positive upward in colour science plots → invert SVG y
    const y = PAD + ((RANGE - b) / (2 * RANGE)) * (SIZE - 2 * PAD);
    return { x, y };
  }

  const tip = points.find((p) => p.name === (hovered ?? selected));

  return (
    <section>
      <h2 style={h2}>CIELAB a*–b* chromaticity plane</h2>
      <p style={caption}>
        Median a* (horizontal) vs median b* (vertical) for each region. Origin =
        neutral (a*=0, b*=0). Axes ±{RANGE}. Illuminant CIE D65.
      </p>
      <div style={{ position: "relative", display: "inline-block" }}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          style={{ border: "1px solid #ccc", background: "#fafafa", maxWidth: "100%" }}
          role="img"
          aria-label="CIELAB a-star versus b-star scatter plot"
        >
          {/* axes */}
          <line
            x1={PAD}
            y1={SIZE / 2}
            x2={SIZE - PAD}
            y2={SIZE / 2}
            stroke="#888"
            strokeWidth={1}
          />
          <line
            x1={SIZE / 2}
            y1={PAD}
            x2={SIZE / 2}
            y2={SIZE - PAD}
            stroke="#888"
            strokeWidth={1}
          />
          <text x={SIZE - PAD - 8} y={SIZE / 2 - 6} fontSize={11} fill="#444">
            a*
          </text>
          <text x={SIZE / 2 + 6} y={PAD + 12} fontSize={11} fill="#444">
            b*
          </text>
          <text x={PAD} y={SIZE / 2 - 6} fontSize={10} fill="#777">
            −{RANGE}
          </text>
          <text x={SIZE - PAD - 18} y={SIZE / 2 + 14} fontSize={10} fill="#777">
            +{RANGE}
          </text>
          <text x={SIZE / 2 + 4} y={SIZE - PAD + 4} fontSize={10} fill="#777">
            −{RANGE}
          </text>
          <text x={SIZE / 2 + 4} y={PAD - 4} fontSize={10} fill="#777">
            +{RANGE}
          </text>

          {points.map((p) => {
            const { x, y } = toXy(p.a, p.b);
            const active = selected === p.name || hovered === p.name;
            const stroke =
              REGION_STROKE[p.name as FaceRegionName] ?? "#333";
            return (
              <g key={p.name}>
                <circle
                  cx={x}
                  cy={y}
                  r={active ? 7 : 5}
                  fill={stroke}
                  stroke="#fff"
                  strokeWidth={1.5}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHovered(p.name)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => onSelect(selected === p.name ? null : p.name)}
                >
                  <title>
                    {formatRegionLabel(p.name)}: a*={fmt(p.a)}, b*={fmt(p.b)}
                  </title>
                </circle>
              </g>
            );
          })}
        </svg>
        {tip ? (
          <div style={tooltip} role="status">
            <strong>{formatRegionLabel(tip.name)}</strong>
            <div style={mono}>
              a* = {fmt(tip.a)}
              <br />
              b* = {fmt(tip.b)}
              <br />
              L* = {fmt(tip.L)}
              <br />
              C* = {fmt(tip.C)} &nbsp; h° = {fmt(tip.h)}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

const h2: CSSProperties = { fontSize: "1.15rem", margin: "0 0 0.35rem", fontWeight: 600 };
const caption: CSSProperties = { margin: "0 0 0.75rem", color: "#555", fontSize: "0.9rem" };
const tooltip: CSSProperties = {
  marginTop: 8,
  background: "#fff",
  border: "1px solid #bbb",
  padding: "0.5rem 0.65rem",
  borderRadius: 4,
  minWidth: 140,
  maxWidth: 280,
};
const mono: CSSProperties = {
  fontFamily: "ui-monospace, monospace",
  fontSize: "0.8rem",
  marginTop: 4,
};
