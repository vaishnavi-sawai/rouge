"use client";

import type { CSSProperties } from "react";
import type { PersonalColourProfileResponse } from "@rouge/shared-types";
import { fmt } from "@/lib/visualization/regions";

type Props = {
  profile: PersonalColourProfileResponse;
};

const PAIR_LABELS: Record<string, string> = {
  skin_hair: "skin → hair",
  skin_eyes: "skin → eyes",
  skin_lips: "skin → lips",
};

export function ContrastPanel({ profile }: Props) {
  const pairs = Object.entries(profile.relationships);

  return (
    <section>
      <h2 style={h2}>Contrast measurements</h2>
      <p style={caption}>
        Pairwise differences relative to representative skin colour. ΔL* = L*_x −
        L*_skin; ΔC* = C*_x − C*_skin; Δh° = signed shortest hue difference;
        ΔE₀₀ = CIEDE2000 (kL=kC=kH=1). Exact numerical values.
      </p>

      {pairs.length === 0 ? (
        <p>No pairwise relationships available.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={table}>
            <thead>
              <tr>
                {["pair", "ΔL*", "ΔC*", "Δh°", "ΔE₀₀ (CIEDE2000)"].map((h) => (
                  <th key={h} style={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pairs.map(([key, row]) => (
                <tr key={key}>
                  <td style={td}>{PAIR_LABELS[key] ?? key}</td>
                  <td style={tdMono}>{fmt(row.deltaL)}</td>
                  <td style={tdMono}>{fmt(row.deltaC)}</td>
                  <td style={tdMono}>{fmt(row.deltaH)}</td>
                  <td style={tdMono}>{fmt(row.deltaE2000)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3 style={{ fontSize: "1rem", marginTop: "1.25rem" }}>
        Representative CIELAB anchors
      </h3>
      <div style={{ overflowX: "auto" }}>
        <table style={table}>
          <thead>
            <tr>
              {["group", "L*", "a*", "b*", "C*", "h°", "n"].map((h) => (
                <th key={h} style={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(profile.representatives).map(([name, row]) => (
              <tr key={name}>
                <td style={td}>{name}</td>
                <td style={tdMono}>{fmt(row.L)}</td>
                <td style={tdMono}>{fmt(row.a)}</td>
                <td style={tdMono}>{fmt(row.b)}</td>
                <td style={tdMono}>{fmt(row.C)}</td>
                <td style={tdMono}>{fmt(row.h)}</td>
                <td style={tdMono}>{row.sampleCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const h2: CSSProperties = { fontSize: "1.15rem", margin: "0 0 0.35rem", fontWeight: 600 };
const caption: CSSProperties = { margin: "0 0 0.75rem", color: "#555", fontSize: "0.9rem" };
const table: CSSProperties = { borderCollapse: "collapse", width: "100%", fontSize: "0.85rem" };
const th: CSSProperties = {
  textAlign: "left",
  borderBottom: "1px solid #bbb",
  padding: "0.35rem 0.5rem",
  whiteSpace: "nowrap",
};
const td: CSSProperties = { padding: "0.35rem 0.5rem", borderBottom: "1px solid #eee" };
const tdMono: CSSProperties = { ...td, fontFamily: "ui-monospace, monospace" };
