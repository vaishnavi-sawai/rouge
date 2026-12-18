"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PatternsAnalysisResponse } from "@rouge/shared-types";
import { ScatterPlot } from "@/components/analysis/ScatterPlot";

type ProfileOption = {
  id: string;
  photoId: string;
  photoName: string;
  version: string;
  createdAt: string;
};

export default function AnalysisPage() {
  const [profiles, setProfiles] = useState<ProfileOption[]>([]);
  const [profileId, setProfileId] = useState("");
  const [data, setData] = useState<PatternsAnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/profiles");
      if (!res.ok) {
        setError("Failed to load profiles");
        return;
      }
      const list = (await res.json()) as ProfileOption[];
      setProfiles(list);
      if (list[0]) setProfileId(list[0].id);
    })();
  }, []);

  async function runAnalysis() {
    if (!profileId) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch(
        `/api/analysis/patterns?profileId=${encodeURIComponent(profileId)}`,
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error ?? "Analysis failed");
      }
      setData(payload as PatternsAnalysisResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: "2rem auto", padding: "0 1rem" }}>
      <p>
        <Link href="/">← Rouge</Link>
        {" · "}
        <Link href="/analysis/models">Models</Link>
      </p>
      <h1>Pattern analysis</h1>
      <p>
        Relates rated product colours to your skin Lab from a personal colour
        profile. Correlations with small n are interesting, not proven.
      </p>

      {profiles.length === 0 ? (
        <p>
          No personal colour profiles yet.{" "}
          <Link href="/upload">Upload a photo</Link>, run face → colour →
          profile first.
        </p>
      ) : (
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "end" }}>
          <label style={{ flex: 1 }}>
            Reference profile
            <select
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
              style={{ display: "block", width: "100%" }}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.photoName} ({p.version}) — {p.createdAt.slice(0, 10)}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => void runAnalysis()} disabled={loading}>
            {loading ? "Running…" : "Run analysis"}
          </button>
        </div>
      )}

      {error ? <p style={{ color: "crimson" }}>{error}</p> : null}

      {data ? (
        <section style={{ marginTop: "1.5rem" }}>
          <p>
            n = {data.n} rated shades · skin L* {data.skin.L.toFixed(1)}, C*{" "}
            {data.skin.C.toFixed(1)}, h° {data.skin.h.toFixed(1)}
          </p>
          {data.warnings.map((w) => (
            <p key={w} style={{ color: "#866" }}>
              {w}
            </p>
          ))}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "1rem",
              marginTop: "1rem",
            }}
          >
            <ScatterPlot
              title="Rating vs Hue"
              xLabel="Hue (°)"
              yLabel="Rating"
              points={data.points.map((p) => ({
                x: p.h,
                y: p.lookRating,
                label: `${p.brandName} ${p.shadeName}`,
              }))}
            />
            <ScatterPlot
              title="Rating vs Chroma"
              xLabel="Chroma C*"
              yLabel="Rating"
              points={data.points.map((p) => ({
                x: p.C,
                y: p.lookRating,
                label: `${p.brandName} ${p.shadeName}`,
              }))}
            />
            <ScatterPlot
              title="Rating vs contrast (|ΔL*|)"
              xLabel="|ΔL*|"
              yLabel="Rating"
              points={data.points.map((p) => ({
                x: p.contrast,
                y: p.lookRating,
                label: `${p.brandName} ${p.shadeName}`,
              }))}
            />
            <ScatterPlot
              title="Rating vs ΔE₀₀"
              xLabel="ΔE₀₀"
              yLabel="Rating"
              points={data.points.map((p) => ({
                x: p.deltaE2000,
                y: p.lookRating,
                label: `${p.brandName} ${p.shadeName}`,
              }))}
            />
          </div>

          <h2>Correlations</h2>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th align="left">x</th>
                <th align="right">Pearson</th>
                <th align="right">Spearman</th>
                <th align="left">caveat</th>
              </tr>
            </thead>
            <tbody>
              {data.correlations.map((c) => (
                <tr key={c.x}>
                  <td>{c.x}</td>
                  <td align="right">
                    {c.pearson == null ? "—" : c.pearson.toFixed(3)}
                  </td>
                  <td align="right">
                    {c.spearman == null ? "—" : c.spearman.toFixed(3)}
                  </td>
                  <td style={{ fontSize: "0.85rem", color: "#666" }}>
                    {c.caveat ?? ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </main>
  );
}
