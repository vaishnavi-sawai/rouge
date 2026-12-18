# Colour science assumptions (Milestone 4)

This document describes how Rouge converts camera RGB samples into CIELAB / LCh
measurements. Values are **numerical only** — no warm/cool, season, or product
interpretation is applied.

## RGB assumptions

| Item | Value |
|------|--------|
| Encoding | IEC 61966-2-1 **sRGB** (gamma-encoded) |
| Storage | 8-bit channels in `[0, 255]` from decoded image files |
| Decode | Channels scaled to `[0, 1]`, clipped, then linearized with the sRGB transfer function |
| Working space | Linear-light sRGB relative to CIE **D65** |

Images are opened with Pillow and converted to RGB mode before sampling. No
camera colour profile or EXIF white-balance correction is applied in this
milestone.

## Colour spaces

1. **Linear sRGB** — after inverse companding.
2. **CIE XYZ** — relative colorimetry, Y scaled so the D65 white has `Yn = 100`.
3. **CIELAB (CIE 1976 L\*a\*b\*)** — perceptual opponent space.
4. **CIE LCh** — polar form of a\*b\* (`C\*`, `h°`).

## Illuminant and white point

| Item | Value |
|------|--------|
| Illuminant | CIE **D65** |
| Observer | CIE 1931 2° |
| White point XYZ | `Xn = 95.047`, `Yn = 100.000`, `Zn = 108.883` |

## Conversion method

Implementation: `services/vision/app/colour/convert.py`

1. sRGB channel decode (IEC 61966-2-1 piecewise function).
2. Multiply by the IEC sRGB→XYZ (D65) matrix.
3. Scale to the Yn=100 domain.
4. Apply CIE 1976 XYZ→L\*a\*b\* with `ε = 216/24389`, `κ = 24389/27`.
5. `C\* = sqrt(a\*² + b\*²)`, `h° = atan2(b\*, a\*)` in `[0, 360)`.

References: IEC 61966-2-1; CIE 15; Bruce Lindbloom reference equations.

## Region sampling and statistics

Valid pixels are those inside each facial-region polygon (PIL fill), clipped to
the image. For each region:

* **Raw:** RGB mean / median / std and sample counts.
* **Derived:** mean & median L\*/a\*/b\*, chroma, hue, and standard deviations.

Robustness:

* Means use samples whose L\* lies between the 5th and 95th percentiles.
* Medians use all in-mask pixels.
* Primary `chroma` / `hue` are the polar form of **median** a\*/b\*.
* Per-pixel hue uses circular mean / circular std.

## Versioning

Results are stored as `ColourAnalysis` rows keyed by `(photoId, version)`.
Current schema version: **`1.0.0`** (`COLOUR_ANALYSIS_VERSION`).
