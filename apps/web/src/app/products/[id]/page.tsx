"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type {
  ProductResponse,
  ShadeResponse,
  UpsertShadeRatingRequest,
  WearFrequency,
} from "@rouge/shared-types";

const FREQUENCIES: WearFrequency[] = [
  "never",
  "rarely",
  "sometimes",
  "often",
  "daily",
];

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const [product, setProduct] = useState<ProductResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedShadeId, setSelectedShadeId] = useState<string | null>(null);
  const [ratingForm, setRatingForm] = useState<UpsertShadeRatingRequest>({
    lookRating: 5,
    wouldBuyAgain: true,
    wearFrequency: "sometimes",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch(`/api/products/${params.id}`);
    if (!res.ok) {
      setError("Product not found");
      return;
    }
    const data = (await res.json()) as ProductResponse;
    setProduct(data);
    const first = data.shades[0];
    if (first) {
      setSelectedShadeId(first.id);
      if (first.rating) {
        setRatingForm({
          lookRating: first.rating.lookRating,
          wouldBuyAgain: first.rating.wouldBuyAgain,
          wearFrequency: first.rating.wearFrequency,
          notes: first.rating.notes ?? "",
        });
      }
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  function selectShade(shade: ShadeResponse) {
    setSelectedShadeId(shade.id);
    if (shade.rating) {
      setRatingForm({
        lookRating: shade.rating.lookRating,
        wouldBuyAgain: shade.rating.wouldBuyAgain,
        wearFrequency: shade.rating.wearFrequency,
        notes: shade.rating.notes ?? "",
      });
    } else {
      setRatingForm({
        lookRating: 5,
        wouldBuyAgain: true,
        wearFrequency: "sometimes",
        notes: "",
      });
    }
  }

  async function onSaveRating(e: FormEvent) {
    e.preventDefault();
    if (!selectedShadeId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/shades/${selectedShadeId}/rating`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...ratingForm,
          lookRating: Number(ratingForm.lookRating),
          notes: ratingForm.notes || null,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error ?? "Rating save failed");
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rating save failed");
    } finally {
      setSaving(false);
    }
  }

  const selected = product?.shades.find((s) => s.id === selectedShadeId) ?? null;

  if (!product && !error) {
    return (
      <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
        <p>Loading…</p>
      </main>
    );
  }

  if (!product) {
    return (
      <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
        <p>
          <Link href="/products">← Products</Link>
        </p>
        <p style={{ color: "crimson" }}>{error}</p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
      <p>
        <Link href="/products">← Products</Link>
      </p>
      <h1>
        {product.brandName} — {product.name}
      </h1>
      <p>
        {product.category} · {product.finish}
      </p>

      <h2>Shades</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {product.shades.map((shade) => (
          <li key={shade.id} style={{ marginBottom: "0.5rem" }}>
            <button
              type="button"
              onClick={() => selectShade(shade)}
              style={{
                textAlign: "left",
                width: "100%",
                padding: "0.5rem",
                background:
                  shade.id === selectedShadeId ? "#f3f3f3" : "transparent",
                border: "1px solid #ddd",
                cursor: "pointer",
              }}
            >
              <strong>{shade.name}</strong>
              {shade.colour ? (
                <div style={{ fontSize: "0.9rem" }}>
                  L* {shade.colour.L.toFixed(2)} · a* {shade.colour.a.toFixed(2)} ·
                  b* {shade.colour.b.toFixed(2)} · C* {shade.colour.C.toFixed(2)} ·
                  h° {shade.colour.h.toFixed(2)}
                  <br />
                  method: {shade.colour.measurementMethod}
                </div>
              ) : null}
              {shade.rating ? (
                <div style={{ fontSize: "0.9rem" }}>
                  Rating {shade.rating.lookRating}/10 · buy again:{" "}
                  {shade.rating.wouldBuyAgain ? "YES" : "NO"} · wear:{" "}
                  {shade.rating.wearFrequency}
                </div>
              ) : (
                <div style={{ fontSize: "0.9rem" }}>Unrated</div>
              )}
            </button>
          </li>
        ))}
      </ul>

      {selected ? (
        <form
          onSubmit={onSaveRating}
          style={{
            display: "grid",
            gap: "0.75rem",
            marginTop: "1.5rem",
            paddingTop: "1rem",
            borderTop: "1px solid #ddd",
          }}
        >
          <h2 style={{ margin: 0 }}>Rate: {selected.name}</h2>
          <p>How does it look on me?</p>
          <label>
            Look rating (1–10)
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={ratingForm.lookRating}
              onChange={(e) =>
                setRatingForm({
                  ...ratingForm,
                  lookRating: Number(e.target.value),
                })
              }
              style={{ display: "block", width: "100%" }}
            />
            <strong>{ratingForm.lookRating}</strong>
          </label>
          <label>
            Would I buy again?
            <select
              value={ratingForm.wouldBuyAgain ? "yes" : "no"}
              onChange={(e) =>
                setRatingForm({
                  ...ratingForm,
                  wouldBuyAgain: e.target.value === "yes",
                })
              }
              style={{ display: "block", width: "100%" }}
            >
              <option value="yes">YES</option>
              <option value="no">NO</option>
            </select>
          </label>
          <label>
            How frequently do I wear it?
            <select
              value={ratingForm.wearFrequency}
              onChange={(e) =>
                setRatingForm({
                  ...ratingForm,
                  wearFrequency: e.target.value as WearFrequency,
                })
              }
              style={{ display: "block", width: "100%" }}
            >
              {FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <label>
            Notes (optional)
            <input
              value={ratingForm.notes ?? ""}
              onChange={(e) =>
                setRatingForm({ ...ratingForm, notes: e.target.value })
              }
              style={{ display: "block", width: "100%" }}
            />
          </label>
          <button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save rating"}
          </button>
        </form>
      ) : null}

      {error ? <p style={{ color: "crimson" }}>{error}</p> : null}
    </main>
  );
}
