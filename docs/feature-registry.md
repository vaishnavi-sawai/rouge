# Personal colour feature registry (Milestone 5)

Version: **`1.0.0`**

Canonical definitions live in
`services/vision/app/profile/registry.py` and are embedded in every stored
`PersonalColourProfile.featureRegistry` payload. This document mirrors that
registry.

No seasonal labels, beauty categories, or recommendations are derived from
these features.

## Representatives

| Name | Formula | Unit | Source |
|------|---------|------|--------|
| `skin_L` | Sample-count-weighted mean of median L\* over `{left_cheek, right_cheek, forehead, jaw, neck}` | CIELAB L\* | regional medianL |
| `skin_a` | Weighted mean of median a\* over skin regions | CIELAB a\* | regional medianA |
| `skin_b` | Weighted mean of median b\* over skin regions | CIELAB b\* | regional medianB |
| `skin_C` | `sqrt(skin_a² + skin_b²)` | CIELAB C\* | skin_a, skin_b |
| `skin_h` | `atan2(skin_b, skin_a)` in `[0, 360)` | degrees | skin_a, skin_b |
| `skin_sample_count` | Sum of contributing skin `sampleCount` | pixels | regional sampleCount |
| `hair_*` | Median LAB / polar of `hair` region | CIELAB / ° | hair region |
| `eyes_*` | Weighted mean of `{left_eye, right_eye}` medians | CIELAB / ° | eye regions |
| `lips_*` | Weighted mean of `{upper_lip, lower_lip}` medians | CIELAB / ° | lip regions |

## Pairwise relationships (relative to skin)

For each of hair, eyes, lips:

| Name | Formula | Unit |
|------|---------|------|
| `skin_<x>_deltaL` | `L_x − L_skin` | CIELAB ΔL\* |
| `skin_<x>_deltaC` | `C_x − C_skin` | CIELAB ΔC\* |
| `skin_<x>_deltaH` | Signed shortest hue difference `h_x − h_skin` in (−180, 180] | degrees |
| `skin_<x>_deltaE2000` | CIEDE2000(skin Lab, x Lab), kL=kC=kH=1 | ΔE₀₀ |

## Storage

Prisma / Postgres model `PersonalColourProfile` keyed by `(photoId, version)`:

- `representatives` — structured LAB groups
- `relationships` — pairwise ΔL / ΔC / ΔH / ΔE₀₀
- `featureVector` — flat map of every registry feature
- `featureRegistry` — full documentation snapshot

API:

- `POST /analyze/profile` (form: `photoId`) — requires prior colour analysis
- `GET /profiles/{photo_id}`
- `GET /feature-registry`
