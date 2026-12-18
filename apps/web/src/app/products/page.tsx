"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import type {
  CreateProductRequest,
  MeasurementMethod,
  ProductCategory,
  ProductFinish,
  ProductResponse,
} from "@rouge/shared-types";

const CATEGORIES: ProductCategory[] = [
  "lipstick",
  "blush",
  "foundation",
  "eyeshadow",
];

const FINISHES: ProductFinish[] = [
  "matte",
  "satin",
  "demigloss",
  "gloss",
  "cream",
  "powder",
  "liquid",
  "balm",
  "other",
];

const METHODS: MeasurementMethod[] = [
  "physical_sample",
  "website_image_estimate",
  "other",
];

const emptyForm: CreateProductRequest = {
  brandName: "",
  productName: "",
  category: "lipstick",
  finish: "matte",
  shadeName: "",
  L: 50,
  a: 20,
  b: 15,
  measurementMethod: "physical_sample",
  colourNotes: "",
};

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [form, setForm] = useState<CreateProductRequest>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/products");
    if (!res.ok) {
      setError("Failed to load products");
      return;
    }
    setProducts((await res.json()) as ProductResponse[]);
  }

  useEffect(() => {
    void load();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          L: Number(form.L),
          a: Number(form.a),
          b: Number(form.b),
          colourNotes: form.colourNotes || null,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error ?? "Save failed");
      }
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
      <p>
        <Link href="/">← Rouge</Link>
      </p>
      <h1>Products</h1>
      <p>
        Manual CIELAB entry for products you own. Set{" "}
        <code>measurementMethod</code> so physical samples stay distinct from
        website-image estimates.
      </p>

      <form
        onSubmit={onSubmit}
        style={{
          display: "grid",
          gap: "0.75rem",
          marginBottom: "2rem",
          padding: "1rem 0",
          borderTop: "1px solid #ddd",
          borderBottom: "1px solid #ddd",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Add shade</h2>
        <label>
          Brand
          <input
            required
            value={form.brandName}
            onChange={(e) => setForm({ ...form, brandName: e.target.value })}
            style={{ display: "block", width: "100%" }}
          />
        </label>
        <label>
          Product
          <input
            required
            value={form.productName}
            onChange={(e) => setForm({ ...form, productName: e.target.value })}
            style={{ display: "block", width: "100%" }}
          />
        </label>
        <label>
          Shade
          <input
            required
            value={form.shadeName}
            onChange={(e) => setForm({ ...form, shadeName: e.target.value })}
            style={{ display: "block", width: "100%" }}
          />
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <label>
            Category
            <select
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value as ProductCategory,
                })
              }
              style={{ display: "block", width: "100%" }}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label>
            Finish
            <select
              value={form.finish}
              onChange={(e) =>
                setForm({ ...form, finish: e.target.value as ProductFinish })
              }
              style={{ display: "block", width: "100%" }}
            >
              {FINISHES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "0.75rem",
          }}
        >
          {(["L", "a", "b"] as const).map((key) => (
            <label key={key}>
              {key}*
              <input
                required
                type="number"
                step="any"
                value={form[key]}
                onChange={(e) =>
                  setForm({ ...form, [key]: Number(e.target.value) })
                }
                style={{ display: "block", width: "100%" }}
              />
            </label>
          ))}
        </div>
        <label>
          measurementMethod
          <select
            value={form.measurementMethod}
            onChange={(e) =>
              setForm({
                ...form,
                measurementMethod: e.target.value as MeasurementMethod,
              })
            }
            style={{ display: "block", width: "100%" }}
          >
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          Colour notes (optional)
          <input
            value={form.colourNotes ?? ""}
            onChange={(e) => setForm({ ...form, colourNotes: e.target.value })}
            style={{ display: "block", width: "100%" }}
          />
        </label>
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save shade"}
        </button>
        {error ? <p style={{ color: "crimson" }}>{error}</p> : null}
      </form>

      <h2>Catalog</h2>
      {products.length === 0 ? (
        <p>No products yet. Add shades you already own.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {products.map((p) => (
            <li
              key={p.id}
              style={{
                marginBottom: "1rem",
                paddingBottom: "1rem",
                borderBottom: "1px solid #eee",
              }}
            >
              <Link href={`/products/${p.id}`}>
                <strong>
                  {p.brandName} — {p.name}
                </strong>
              </Link>
              <div style={{ fontSize: "0.9rem", color: "#555" }}>
                {p.category} · {p.finish} · {p.shades.length} shade
                {p.shades.length === 1 ? "" : "s"}
              </div>
              <ul>
                {p.shades.map((s) => (
                  <li key={s.id}>
                    {s.name}
                    {s.colour
                      ? ` — L* ${s.colour.L.toFixed(1)}, C* ${s.colour.C.toFixed(1)}, h° ${s.colour.h.toFixed(1)}`
                      : ""}
                    {s.rating ? ` · rated ${s.rating.lookRating}/10` : " · unrated"}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
