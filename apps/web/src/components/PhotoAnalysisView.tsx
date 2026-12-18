"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type {
  ColourAnalysisResponse,
  FaceAnalysisResponse,
  PersonalColourProfileResponse,
  PhotoResponse,
} from "@rouge/shared-types";
import { FaceRegionOverlay } from "@/components/FaceRegionOverlay";

type Props = {
  photoId: string;
};

function fmt(n: number | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return n.toFixed(2);
}

export function PhotoAnalysisView({ photoId }: Props) {
  const [photo, setPhoto] = useState<PhotoResponse | null>(null);
  const [analysis, setAnalysis] = useState<FaceAnalysisResponse | null>(null);
  const [colours, setColours] = useState<ColourAnalysisResponse | null>(null);
  const [profile, setProfile] = useState<PersonalColourProfileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isProfiling, setIsProfiling] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const photoRes = await fetch(`/api/photos/${photoId}`);
        const photoBody = await photoRes.json();
        if (!photoRes.ok) {
          throw new Error(photoBody.error ?? "Failed to load photo");
        }
        if (!cancelled) setPhoto(photoBody);

        const analysisRes = await fetch(`/api/photos/${photoId}/analysis`);
        if (analysisRes.ok) {
          const analysisBody = (await analysisRes.json()) as FaceAnalysisResponse;
          if (!cancelled) setAnalysis(analysisBody);
        }

        const colourRes = await fetch(`/api/photos/${photoId}/colour`);
        if (colourRes.ok) {
          const colourBody = (await colourRes.json()) as ColourAnalysisResponse;
          if (!cancelled) setColours(colourBody);
        }

        const profileRes = await fetch(`/api/photos/${photoId}/profile`);
        if (profileRes.ok) {
          const profileBody =
            (await profileRes.json()) as PersonalColourProfileResponse;
          if (!cancelled) setProfile(profileBody);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load photo");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [photoId]);

  async function runAnalysis() {
    setIsAnalyzing(true);
    setError(null);
    try {
      const response = await fetch(`/api/photos/${photoId}/analyze`, {
        method: "POST",
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof body.error === "string" ? body.error : "Face analysis failed",
        );
      }
      setAnalysis(body as FaceAnalysisResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Face analysis failed");
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function runColourExtraction() {
    setIsExtracting(true);
    setError(null);
    try {
      const response = await fetch(`/api/photos/${photoId}/colour`, {
        method: "POST",
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof body.error === "string" ? body.error : "Colour extraction failed",
        );
      }
      setColours(body as ColourAnalysisResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Colour extraction failed");
    } finally {
      setIsExtracting(false);
    }
  }

  async function runProfileBuild() {
    setIsProfiling(true);
    setError(null);
    try {
      const response = await fetch(`/api/photos/${photoId}/profile`, {
        method: "POST",
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof body.error === "string" ? body.error : "Profile build failed",
        );
      }
      setProfile(body as PersonalColourProfileResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Profile build failed");
    } finally {
      setIsProfiling(false);
    }
  }

  if (loading) {
    return <main style={{ padding: "2rem" }}>Loading…</main>;
  }

  if (!photo) {
    return (
      <main style={{ padding: "2rem" }}>
        <p role="alert">{error ?? "Photo not found"}</p>
        <Link href="/upload">Back to upload</Link>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 960, margin: "2rem auto", padding: "0 1rem" }}>
      <p>
        <Link href="/upload">← Upload another</Link>
        {analysis && colours && profile ? (
          <>
            {" · "}
            <Link href={`/photos/${photo.id}/visualize`}>Open visualization</Link>
          </>
        ) : null}
      </p>
      <h1>Face regions & colour measurements</h1>
      <p>
        Photo ID: <code>{photo.id}</code>
      </p>

      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        <button type="button" onClick={() => void runAnalysis()} disabled={isAnalyzing}>
          {isAnalyzing ? "Analyzing…" : analysis ? "Re-run face detection" : "Detect face regions"}
        </button>
        <button
          type="button"
          onClick={() => void runColourExtraction()}
          disabled={isExtracting || !analysis}
        >
          {isExtracting
            ? "Extracting…"
            : colours
              ? "Re-run colour extraction"
              : "Extract region colours"}
        </button>
        <button
          type="button"
          onClick={() => void runProfileBuild()}
          disabled={isProfiling || !colours}
        >
          {isProfiling
            ? "Building…"
            : profile
              ? "Re-build colour profile"
              : "Build colour profile"}
        </button>
      </div>

      {error ? (
        <p role="alert" style={{ color: "#b00020" }}>
          {error}
        </p>
      ) : null}

      <FaceRegionOverlay
        imageUrl={photo.url}
        imageWidth={photo.width}
        imageHeight={photo.height}
        analysis={analysis}
        confidence={analysis?.detectionConfidence}
      />

      {colours ? (
        <section style={{ marginTop: "2rem" }}>
          <h2>Colour measurements (v{colours.version})</h2>
          <p style={{ fontSize: "0.9rem", color: "#555" }}>
            Illuminant {String(colours.assumptions.illuminant)}; numerical CIELAB / LCh only.
          </p>
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                borderCollapse: "collapse",
                width: "100%",
                fontSize: "0.85rem",
              }}
            >
              <thead>
                <tr>
                  {[
                    "region",
                    "n",
                    "mean L",
                    "median L",
                    "mean a",
                    "median a",
                    "mean b",
                    "median b",
                    "C*",
                    "h°",
                    "σL",
                    "σa",
                    "σb",
                  ].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        borderBottom: "1px solid #ccc",
                        padding: "0.35rem 0.5rem",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {colours.derivedMeasurements.map((row) => (
                  <tr key={row.name}>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{row.name}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{row.sampleCount}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.meanL)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.medianL)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.meanA)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.medianA)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.meanB)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.medianB)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.chroma)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.hue)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.stdL)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.stdA)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.stdB)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {colours.warnings.length > 0 ? (
            <ul style={{ marginTop: "1rem", color: "#8a6d00" }}>
              {colours.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {profile ? (
        <section style={{ marginTop: "2rem" }}>
          <h2>Personal colour profile (v{profile.version})</h2>
          <p style={{ fontSize: "0.9rem", color: "#555" }}>
            Numerical feature vector only — no seasonal or beauty labels.
          </p>

          <h3>Representatives</h3>
          <div style={{ overflowX: "auto" }}>
            <table style={{ borderCollapse: "collapse", fontSize: "0.85rem", width: "100%" }}>
              <thead>
                <tr>
                  {["group", "L*", "a*", "b*", "C*", "h°", "n", "sources"].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        borderBottom: "1px solid #ccc",
                        padding: "0.35rem 0.5rem",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(profile.representatives).map(([name, row]) => (
                  <tr key={name}>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{name}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.L)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.a)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.b)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.C)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.h)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{row.sampleCount}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>
                      {row.sourceRegions.join(", ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ marginTop: "1.25rem" }}>Pairwise relationships</h3>
          <div style={{ overflowX: "auto" }}>
            <table style={{ borderCollapse: "collapse", fontSize: "0.85rem", width: "100%" }}>
              <thead>
                <tr>
                  {["pair", "ΔL*", "ΔC*", "Δh°", "ΔE₀₀"].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        borderBottom: "1px solid #ccc",
                        padding: "0.35rem 0.5rem",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(profile.relationships).map(([name, row]) => (
                  <tr key={name}>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{name}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.deltaL)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.deltaC)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.deltaH)}</td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{fmt(row.deltaE2000)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ marginTop: "1.25rem" }}>Feature vector</h3>
          <div style={{ overflowX: "auto" }}>
            <table style={{ borderCollapse: "collapse", fontSize: "0.85rem", width: "100%" }}>
              <thead>
                <tr>
                  {["feature", "value", "unit"].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        borderBottom: "1px solid #ccc",
                        padding: "0.35rem 0.5rem",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {profile.featureRegistry.map((spec) => (
                  <tr key={spec.name}>
                    <td style={{ padding: "0.35rem 0.5rem" }}>
                      <code>{spec.name}</code>
                    </td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>
                      {fmt(profile.featureVector[spec.name])}
                    </td>
                    <td style={{ padding: "0.35rem 0.5rem" }}>{spec.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </main>
  );
}
