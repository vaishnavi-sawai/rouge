"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import type {
  ColourAnalysisResponse,
  FaceAnalysisResponse,
  PersonalColourProfileResponse,
  PhotoResponse,
} from "@rouge/shared-types";
import { ALL_REGION_NAMES } from "@/lib/visualization/regions";
import { InteractiveRegionOverlay } from "@/components/visualization/InteractiveRegionOverlay";
import { RegionSwatches } from "@/components/visualization/RegionSwatches";
import { LabLchTable } from "@/components/visualization/LabLchTable";
import { AbScatterPlot } from "@/components/visualization/AbScatterPlot";
import { LchPolarPlot } from "@/components/visualization/LchPolarPlot";
import { ContrastPanel } from "@/components/visualization/ContrastPanel";

type Props = {
  photoId: string;
};

export function ProfileVisualization({ photoId }: Props) {
  const [photo, setPhoto] = useState<PhotoResponse | null>(null);
  const [analysis, setAnalysis] = useState<FaceAnalysisResponse | null>(null);
  const [colours, setColours] = useState<ColourAnalysisResponse | null>(null);
  const [profile, setProfile] = useState<PersonalColourProfileResponse | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(ALL_REGION_NAMES.map((n) => [n, true])),
  );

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

        const [analysisRes, colourRes, profileRes] = await Promise.all([
          fetch(`/api/photos/${photoId}/analysis`),
          fetch(`/api/photos/${photoId}/colour`),
          fetch(`/api/photos/${photoId}/profile`),
        ]);

        if (analysisRes.ok && !cancelled) {
          setAnalysis((await analysisRes.json()) as FaceAnalysisResponse);
        }
        if (colourRes.ok && !cancelled) {
          setColours((await colourRes.json()) as ColourAnalysisResponse);
        }
        if (profileRes.ok && !cancelled) {
          setProfile((await profileRes.json()) as PersonalColourProfileResponse);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load");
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

  function toggleRegion(name: string) {
    setEnabled((current) => ({ ...current, [name]: !(current[name] !== false) }));
  }

  if (loading) {
    return <main style={page}>Loading visualization…</main>;
  }

  if (!photo) {
    return (
      <main style={page}>
        <p role="alert">{error ?? "Photo not found"}</p>
        <Link href="/upload">Back to upload</Link>
      </main>
    );
  }

  const missing: string[] = [];
  if (!analysis) missing.push("face regions");
  if (!colours) missing.push("colour measurements");
  if (!profile) missing.push("personal colour profile");

  return (
    <main style={page}>
      <p>
        <Link href={`/photos/${photoId}`}>← Analysis</Link>
        {" · "}
        <Link href="/upload">Upload</Link>
      </p>

      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.35rem" }}>
        Profile visualization
      </h1>
      <p style={{ color: "#555", marginTop: 0 }}>
        Scientific colourimetry display (CIE D65). No seasonal labels or
        recommendations. Photo ID: <code>{photo.id}</code>
      </p>

      {error ? (
        <p role="alert" style={{ color: "#b00020" }}>
          {error}
        </p>
      ) : null}

      {missing.length > 0 ? (
        <p style={{ background: "#fff8e6", border: "1px solid #e0c36a", padding: "0.75rem" }}>
          Missing data for: {missing.join(", ")}. Complete those steps on the{" "}
          <Link href={`/photos/${photoId}`}>analysis page</Link> first.
        </p>
      ) : null}

      {selected ? (
        <p style={{ fontSize: "0.9rem" }}>
          Selected region: <strong>{selected.replaceAll("_", " ")}</strong>{" "}
          <button type="button" onClick={() => setSelected(null)}>
            Clear
          </button>
        </p>
      ) : null}

      {analysis ? (
        <div style={section}>
          <InteractiveRegionOverlay
            imageUrl={photo.url}
            imageWidth={photo.width}
            imageHeight={photo.height}
            analysis={analysis}
            colours={colours}
            enabled={enabled}
            selected={selected}
            onSelect={setSelected}
            onToggle={toggleRegion}
          />
        </div>
      ) : null}

      {colours ? (
        <>
          <div style={section}>
            <RegionSwatches
              colours={colours}
              enabled={enabled}
              selected={selected}
              onSelect={setSelected}
            />
          </div>
          <div style={section}>
            <LabLchTable
              colours={colours}
              enabled={enabled}
              selected={selected}
              onSelect={setSelected}
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "1.5rem",
              marginTop: "1.5rem",
            }}
          >
            <AbScatterPlot
              colours={colours}
              enabled={enabled}
              selected={selected}
              onSelect={setSelected}
            />
            <LchPolarPlot
              colours={colours}
              enabled={enabled}
              selected={selected}
              onSelect={setSelected}
            />
          </div>
        </>
      ) : null}

      {profile ? (
        <div style={section}>
          <ContrastPanel profile={profile} />
        </div>
      ) : null}
    </main>
  );
}

const page: CSSProperties = {
  maxWidth: 1100,
  margin: "2rem auto",
  padding: "0 1rem 3rem",
};

const section: CSSProperties = {
  marginTop: "2rem",
  paddingTop: "1rem",
  borderTop: "1px solid #e5e5e5",
};
