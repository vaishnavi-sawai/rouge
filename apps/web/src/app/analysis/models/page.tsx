"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ModelsAnalysisResponse } from "@rouge/shared-types";

type ProfileOption = {
  id: string;
  photoId: string;
  photoName: string;
  version: string;
  createdAt: string;
};

export default function ModelsPage() {
  const [profiles, setProfiles] = useState<ProfileOption[]>([]);
  const [profileId, setProfileId] = useState("");
  const [data, setData] = useState<ModelsAnalysisResponse | null>(null);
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

  async function runModels() {
    if (!profileId) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch(
        `/api/analysis/models?profileId=${encodeURIComponent(profileId)}`,
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error ?? "Model fit failed");
      }
      setData(payload as ModelsAnalysisResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Model fit failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: "2rem auto", padding: "0 1rem" }}>
      <p>
        <Link href="/">← Rouge</Link>
        {" · "}
        <Link href="/analysis">Patterns</Link>
      </p>
      <h1>Prediction models</h1>
      <p>
        Model 0 predicts your average rating. Models 1–2 use colour deltas (and
        category/finish). Keep a model only if it beats the baseline on
        leave-one-out MAE.
      </p>

      {profiles.length === 0 ? (
        <p>
          No profiles yet. Complete a personal colour profile first, then rate
          products.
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
          <button type="button" onClick={() => void runModels()} disabled={loading}>
            {loading ? "Fitting…" : "Fit models"}
          </button>
        </div>
      )}

      {error ? <p style={{ color: "crimson" }}>{error}</p> : null}

      {data ? (
        <section style={{ marginTop: "1.5rem" }}>
          <p>n = {data.n}</p>
          {data.warnings.map((w) => (
            <p key={w} style={{ color: "#866" }}>
              {w}
            </p>
          ))}

          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th align="left">Model</th>
                <th align="left">Description</th>
                <th align="right">LOO MAE</th>
                <th align="right">LOO R²</th>
                <th align="left">Beats baseline?</th>
              </tr>
            </thead>
            <tbody>
              {data.models.map((m) => (
                <tr key={m.name}>
                  <td>
                    <strong>{m.name}</strong>
                  </td>
                  <td>{m.description}</td>
                  <td align="right">
                    {m.mae == null ? "—" : m.mae.toFixed(3)}
                  </td>
                  <td align="right">
                    {m.r2 == null ? "—" : m.r2.toFixed(3)}
                  </td>
                  <td>
                    {m.beatsBaseline == null
                      ? "—"
                      : m.beatsBaseline
                        ? "YES — candidate to keep"
                        : "no"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {data.models.map((m) =>
            m.coefficients ? (
              <details key={`${m.name}-coef`} style={{ marginTop: "1rem" }}>
                <summary>{m.name} coefficients</summary>
                <pre style={{ fontSize: "0.85rem", overflow: "auto" }}>
                  {JSON.stringify(m.coefficients, null, 2)}
                </pre>
              </details>
            ) : null,
          )}
        </section>
      ) : null}
    </main>
  );
}
