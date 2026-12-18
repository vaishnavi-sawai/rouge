"use client";

import { useMemo, useState } from "react";
import type { FaceAnalysisResponse, FaceRegionName } from "@rouge/shared-types";

const REGION_COLORS: Record<FaceRegionName, string> = {
  left_cheek: "rgba(255, 99, 132, 0.35)",
  right_cheek: "rgba(255, 159, 64, 0.35)",
  forehead: "rgba(255, 205, 86, 0.35)",
  jaw: "rgba(75, 192, 192, 0.35)",
  neck: "rgba(54, 162, 235, 0.35)",
  left_eye: "rgba(153, 102, 255, 0.45)",
  right_eye: "rgba(201, 203, 207, 0.45)",
  upper_lip: "rgba(255, 99, 255, 0.4)",
  lower_lip: "rgba(99, 255, 132, 0.4)",
  hair: "rgba(120, 80, 40, 0.35)",
};

const ALL_REGIONS = Object.keys(REGION_COLORS) as FaceRegionName[];

type Props = {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  analysis: FaceAnalysisResponse | null;
  confidence?: number | null;
};

export function FaceRegionOverlay({
  imageUrl,
  imageWidth,
  imageHeight,
  analysis,
  confidence,
}: Props) {
  const [enabled, setEnabled] = useState<Record<FaceRegionName, boolean>>(() =>
    Object.fromEntries(ALL_REGIONS.map((name) => [name, true])) as Record<
      FaceRegionName,
      boolean
    >,
  );

  const visibleRegions = useMemo(() => {
    if (!analysis) return [];
    return analysis.regions.filter((region) => enabled[region.name]);
  }, [analysis, enabled]);

  function toggle(name: FaceRegionName) {
    setEnabled((current) => ({ ...current, [name]: !current[name] }));
  }

  return (
    <div>
      {(confidence != null || analysis) && (
        <p style={{ marginBottom: "0.75rem" }}>
          Detection confidence:{" "}
          <strong>
            {((confidence ?? analysis?.detectionConfidence ?? 0) * 100).toFixed(1)}%
          </strong>
        </p>
      )}

      <div
        style={{
          position: "relative",
          display: "inline-block",
          maxWidth: "100%",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt="Uploaded face"
          width={imageWidth}
          height={imageHeight}
          style={{ display: "block", maxWidth: "100%", height: "auto" }}
        />
        {analysis ? (
          <svg
            viewBox={`0 0 ${analysis.imageWidth} ${analysis.imageHeight}`}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
            }}
          >
            {visibleRegions.map((region) => (
              <polygon
                key={region.name}
                points={region.polygon.map(([x, y]) => `${x},${y}`).join(" ")}
                fill={REGION_COLORS[region.name]}
                stroke="rgba(0,0,0,0.45)"
                strokeWidth={1}
              />
            ))}
          </svg>
        ) : null}
      </div>

      {analysis ? (
        <fieldset style={{ marginTop: "1rem", border: "1px solid #ccc", padding: "0.75rem" }}>
          <legend>Regions</legend>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
              gap: "0.35rem 1rem",
            }}
          >
            {ALL_REGIONS.map((name) => (
              <label key={name} style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={enabled[name]}
                  onChange={() => toggle(name)}
                />
                <span
                  style={{
                    width: 12,
                    height: 12,
                    background: REGION_COLORS[name],
                    border: "1px solid #666",
                    display: "inline-block",
                  }}
                />
                {name.replaceAll("_", " ")}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {analysis?.warnings?.length ? (
        <ul style={{ marginTop: "1rem", color: "#8a6d00" }}>
          {analysis.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
