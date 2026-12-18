"use client";

import { useMemo, useState, type CSSProperties } from "react";
import type {
  ColourAnalysisResponse,
  DerivedRegionColourMeasurements,
  FaceAnalysisResponse,
  FaceRegionName,
  RawRegionColourMeasurements,
} from "@rouge/shared-types";
import {
  ALL_REGION_NAMES,
  REGION_FILL,
  REGION_STROKE,
  fmt,
  formatRegionLabel,
} from "@/lib/visualization/regions";

type Props = {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  analysis: FaceAnalysisResponse;
  colours: ColourAnalysisResponse | null;
  enabled: Record<string, boolean>;
  selected: string | null;
  onSelect: (name: string | null) => void;
  onToggle: (name: string) => void;
};

export function InteractiveRegionOverlay({
  imageUrl,
  imageWidth,
  imageHeight,
  analysis,
  colours,
  enabled,
  selected,
  onSelect,
  onToggle,
}: Props) {
  const [hovered, setHovered] = useState<string | null>(null);

  const derivedByName = useMemo(() => {
    const map = new Map<string, DerivedRegionColourMeasurements>();
    for (const row of colours?.derivedMeasurements ?? []) {
      map.set(row.name, row);
    }
    return map;
  }, [colours]);

  const rawByName = useMemo(() => {
    const map = new Map<string, RawRegionColourMeasurements>();
    for (const row of colours?.rawMeasurements ?? []) {
      map.set(row.name, row);
    }
    return map;
  }, [colours]);

  const visible = analysis.regions.filter((r) => enabled[r.name] !== false);
  const tipName = hovered ?? selected;
  const tipDerived = tipName ? derivedByName.get(tipName) : undefined;
  const tipRaw = tipName ? rawByName.get(tipName) : undefined;

  return (
    <section>
      <h2 style={h2}>Original photo + facial region overlays</h2>
      <p style={caption}>
        CIELAB-linked region masks from MediaPipe Face Landmarker. Hover a
        polygon for exact numerical values. Click to select.
      </p>

      <div style={{ position: "relative", display: "inline-block", maxWidth: "100%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt="Original photograph"
          width={imageWidth}
          height={imageHeight}
          style={{ display: "block", maxWidth: "100%", height: "auto" }}
        />
        <svg
          viewBox={`0 0 ${analysis.imageWidth} ${analysis.imageHeight}`}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          role="img"
          aria-label="Facial region overlays"
        >
          {visible.map((region) => {
            const name = region.name as FaceRegionName;
            const isSelected = selected === region.name;
            const isHovered = hovered === region.name;
            return (
              <polygon
                key={region.name}
                points={region.polygon.map(([x, y]) => `${x},${y}`).join(" ")}
                fill={REGION_FILL[name] ?? "rgba(0,0,0,0.2)"}
                stroke={isSelected || isHovered ? "#111" : REGION_STROKE[name] ?? "#333"}
                strokeWidth={isSelected ? 3 : isHovered ? 2.5 : 1.25}
                style={{ cursor: "pointer", opacity: isSelected || isHovered ? 1 : 0.9 }}
                onMouseEnter={() => setHovered(region.name)}
                onMouseLeave={() => setHovered(null)}
                onClick={() =>
                  onSelect(selected === region.name ? null : region.name)
                }
              >
                <title>
                  {formatRegionLabel(region.name)}
                  {tipDerived
                    ? ` — L*=${fmt(tipDerived.medianL)} a*=${fmt(tipDerived.medianA)} b*=${fmt(tipDerived.medianB)}`
                    : ""}
                </title>
              </polygon>
            );
          })}
        </svg>

        {tipName && (tipDerived || tipRaw) ? (
          <div style={tooltip} role="status">
            <strong>{formatRegionLabel(tipName)}</strong>
            {tipDerived ? (
              <div style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.8rem", marginTop: 4 }}>
                <div>L* = {fmt(tipDerived.medianL)}</div>
                <div>a* = {fmt(tipDerived.medianA)}</div>
                <div>b* = {fmt(tipDerived.medianB)}</div>
                <div>C* = {fmt(tipDerived.chroma)}</div>
                <div>h° = {fmt(tipDerived.hue)}</div>
                <div>n = {tipDerived.sampleCount}</div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <fieldset style={fieldset}>
        <legend>Toggle regions</legend>
        <div style={toggleGrid}>
          {ALL_REGION_NAMES.map((name) => (
            <label key={name} style={toggleLabel}>
              <input
                type="checkbox"
                checked={enabled[name] !== false}
                onChange={() => onToggle(name)}
              />
              <button
                type="button"
                onClick={() => onSelect(selected === name ? null : name)}
                style={{
                  ...chip,
                  outline: selected === name ? "2px solid #111" : "none",
                  background: REGION_FILL[name],
                }}
              >
                {formatRegionLabel(name)}
              </button>
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}

const h2: CSSProperties = {
  fontSize: "1.15rem",
  margin: "0 0 0.35rem",
  fontWeight: 600,
};

const caption: CSSProperties = {
  margin: "0 0 0.75rem",
  color: "#555",
  fontSize: "0.9rem",
};

const tooltip: CSSProperties = {
  position: "absolute",
  right: 8,
  top: 8,
  background: "rgba(255,255,255,0.95)",
  border: "1px solid #bbb",
  borderRadius: 4,
  padding: "0.5rem 0.65rem",
  maxWidth: 200,
  boxShadow: "0 1px 4px rgba(0,0,0,0.12)",
  pointerEvents: "none",
};

const fieldset: CSSProperties = {
  marginTop: "0.85rem",
  border: "1px solid #ccc",
  padding: "0.65rem",
};

const toggleGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
  gap: "0.4rem",
};

const toggleLabel: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "0.35rem",
};

const chip: CSSProperties = {
  border: "1px solid #888",
  borderRadius: 3,
  padding: "0.15rem 0.4rem",
  fontSize: "0.8rem",
  cursor: "pointer",
  textAlign: "left",
};
