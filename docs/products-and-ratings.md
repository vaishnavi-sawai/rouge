# Products, ratings, and personal prediction (Milestones 7–10)

## Purpose

Extend Rouge from skin measurement into a **personal product colour dataset**:
manual CIELAB for shades you own, subjective ratings, skin-relative deltas,
correlations, and simple predictive baselines.

No scraping. No seasonal labels. Small-n results are exploratory.

## Schema

| Entity | Role |
|--------|------|
| `Brand` | e.g. Rare Beauty |
| `Product` | e.g. Soft Pinch Liquid Blush — has `category`, `finish` |
| `Shade` | e.g. Joy |
| `ShadeColour` | L\* a\* b\* (required), derived C\* h°, `measurementMethod` |
| `ShadeRating` | look 1–10, `wouldBuyAgain`, `wearFrequency` |

### `measurementMethod`

| Value | Meaning |
|-------|---------|
| `physical_sample` | LAB measured from a physical swatch / instrument |
| `website_image_estimate` | LAB estimated from a website or packaging image |
| `other` | Anything else — note in `notes` |

These are **not** interchangeable. Keep them labelled.

### Categories / finishes

Enums: `lipstick | blush | foundation | eyeshadow` and
`matte | satin | demigloss | gloss | cream | powder | liquid | balm | other`.

## Analysis (Phase 9)

Against a chosen `PersonalColourProfile` skin Lab:

- ΔL\*, ΔC\*, signed Δh°, ΔE₀₀ (same helpers as personal profile)
- **contrast** = `|ΔL*|` (lightness contrast); ΔE₀₀ is reported alongside

Plots: Rating vs Hue / Chroma / contrast / ΔE₀₀.

Correlations: Pearson + Spearman. If `n < 30`, UI and API warn:
interesting, not proven.

## Models (Phase 10)

Leave-one-out evaluation:

| Model | Features |
|-------|----------|
| 0 | Mean rating (baseline) |
| 1 | ΔL, ΔC, ΔH, ΔE₀₀, contrast |
| 2 | Model 1 + category/finish one-hots |

Keep Model 1 or 2 only if LOO MAE beats Model 0.

## API

Web:

- `GET/POST /api/products`
- `GET /api/products/[id]`
- `GET /api/shades/[id]`, `PUT /api/shades/[id]/rating`
- `GET /api/profiles`
- `GET /api/analysis/patterns?profileId=`
- `GET /api/analysis/models?profileId=`

Vision:

- `POST /analyze/product-skin`
- `POST /analyze/correlations`
- `POST /analyze/predict`

## Seed template

See `docs/product-seed-template.json` for empty slots (5 lipstick, 5 blush,
3 foundation, 3 eyeshadow). Fill LAB yourself; do not scrape.
