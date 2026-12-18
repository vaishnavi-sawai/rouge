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
const CX = SIZE / 2;
const CY = SIZE / 2;
const MAX_C = 80;
const R_MAX = SIZE / 2 - 40;

export function LchPolarPlot({ colours, enabled, selected, onSelect }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);

  const points = useMemo(() => {
    return colours.derivedMeasurements
      .filter((r) => enabled[r.name] !== false && r.sampleCount > 0)
      .map((r) => ({
        name: r.name,
        C: r.chroma,
        h: r.hue,
        L: r.medianL,
        a: r.medianA,
        b: r.medianB,
      }));
  }, [colours, enabled]);

  function polar(C: number, hDeg: number): { x: number; y: number } {
    const r = Math.min(C, MAX_C) / MAX_C * R_MAX;
    const rad = (hDeg * Math.PI) / 180;
    // h°=0 along +a* (right); h°=90 along +b* (up in colour science → SVG up = −y)
    return {
      x: CX + r * Math.cos(rad),
      y: CY - r * Math.sin(rad),
    };
  }

  const rings = [20, 40, 60, 80];
  const tip = points.find((p) => p.name === (hovered ?? selected));

  return (
    <section>
      <h2 style={h2}>CIE LCh hue–chroma polar plot</h2>
      <p style={caption}>
        Radial axis = C* (chroma, 0–{MAX_C}); angular axis = h° (hue angle).
        h° = 0° along +a*; h° = 90° along +b*. Derived from median a*/b*.
      </p>
      <div style={{ position: "relative", display: "inline-block" }}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          style={{ border: "1px solid #ccc", background: "#fafafa", maxWidth: "100%" }}
          role="img"
          aria-label="CIE LCh polar plot of hue and chroma"
        >
          {rings.map((c) => (
            <circle
              key={c}
              cx={CX}
              cy={CY}
              r={(c / MAX_C) * R_MAX}
              fill="none"
              stroke="#ddd"
              strokeWidth={1}
            />
          ))}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((h) => {
            const end = polar(MAX_C, h);
            return (
              <line
                key={h}
                x1={CX}
                y1={CY}
                x2={end.x}
                y2={end.y}
                stroke="#e0e0e0"
                strokeWidth={1}
              />
            );
          })}
          <text x={CX + R_MAX + 4} y={CY + 4} fontSize={10} fill="#555">
            h°=0 (+a*)
          </text>
          <text x={CX - 18} y={CY - R_MAX - 6} fontSize={10} fill="#555">
            h°=90 (+b*)
          </text>
          <text x={CX + 4} y={CY - (40 / MAX_C) * R_MAX} fontSize={9} fill="#888">
            C*=40
          </text>

          {points.map((p) => {
            const { x, y } = polar(p.C, p.h);
            const active = selected === p.name || hovered === p.name;
            const stroke = REGION_STROKE[p.name as FaceRegionName] ?? "#333";
            return (
              <circle
                key={p.name}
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
                  {formatRegionLabel(p.name)}: C*={fmt(p.C)}, h°={fmt(p.h)}
                </title>
              </circle>
            );
          })}
        </svg>
        {tip ? (
          <div style={tooltip} role="status">
            <strong>{formatRegionLabel(tip.name)}</strong>
            <div style={mono}>
              C* = {fmt(tip.C)}
              <br />
              h° = {fmt(tip.h)}
              <br />
              L* = {fmt(tip.L)}
              <br />
              a* = {fmt(tip.a)} &nbsp; b* = {fmt(tip.b)}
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
