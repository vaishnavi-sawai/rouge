# Current state

Last updated: 2026-12-18

## Milestone

**Milestones 7–10 — products, ratings, patterns, prediction** (implemented).

Milestones 1–6 (upload → face → colour → profile → visualization) remain underneath.

## What exists

| Area | Status |
|------|--------|
| Brand / Product / Shade / ShadeColour / ShadeRating | Done |
| Manual LAB entry + `measurementMethod` | Done |
| Rating UI (1–10, buy again, wear frequency) | Done |
| Product–skin ΔL / ΔC / ΔH / ΔE₀₀ / contrast | Done |
| Rating vs Hue / Chroma / contrast / ΔE plots | Done |
| Pearson + Spearman with small-n caveat | Done |
| Model 0 / 1 / 2 LOO comparison | Done |

## Flow

1. Build a personal colour profile from a face photo (existing pipeline).
2. Add owned products at `/products` with CIELAB + measurement method.
3. Rate shades on the product detail page.
4. Open `/analysis` with a reference profile — inspect plots and correlations.
5. Open `/analysis/models` — keep a model only if it beats Model 0 MAE.

## Explicitly not implemented

- Scraping / swatch-image LAB extraction
- Seasonal analysis / beauty labels
- Multi-user auth
- Claiming predictive truth from small n

## Verification

| Check | Result |
|-------|--------|
| `npm run typecheck` | Run after schema push |
| Vision `pytest` (product analysis) | Included |
| Postgres `db:push` | Requires Docker Postgres running |
