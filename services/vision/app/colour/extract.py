"""Region pixel sampling and quantitative colour statistics.

Valid pixels for a region are those that:

1. Lie inside the region polygon (inclusive fill via PIL).
2. Lie within image bounds.
3. Survive a light robust filter on L* (values between the 5th and 95th
   percentiles) before **mean** aggregation. Medians use all in-mask pixels.

Raw measurements retain RGB aggregates; derived measurements hold CIELAB / LCh
statistics. No categorical interpretation is performed.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass
from typing import Any

import numpy as np
from PIL import Image, ImageDraw

from app.colour.convert import (
    COLOUR_SCIENCE_META,
    circular_mean_degrees,
    circular_std_degrees,
    srgb_to_lab,
    srgb_to_lch,
)

COLOUR_ANALYSIS_VERSION = "1.0.0"


@dataclass(frozen=True)
class RawRegionMeasurements:
    sampleCount: int
    effectiveSampleCount: int
    rgbMean: list[float]
    rgbMedian: list[float]
    rgbStd: list[float]


@dataclass(frozen=True)
class DerivedRegionMeasurements:
    meanL: float
    medianL: float
    meanA: float
    medianA: float
    meanB: float
    medianB: float
    chroma: float
    hue: float
    meanChroma: float
    medianChroma: float
    meanHue: float
    medianHue: float
    stdL: float
    stdA: float
    stdB: float
    stdChroma: float
    stdHue: float
    sampleCount: int
    effectiveSampleCount: int


def _empty_raw() -> RawRegionMeasurements:
    nan3 = [float("nan"), float("nan"), float("nan")]
    return RawRegionMeasurements(
        sampleCount=0,
        effectiveSampleCount=0,
        rgbMean=nan3,
        rgbMedian=nan3,
        rgbStd=nan3,
    )


def _empty_derived() -> DerivedRegionMeasurements:
    nan = float("nan")
    return DerivedRegionMeasurements(
        meanL=nan,
        medianL=nan,
        meanA=nan,
        medianA=nan,
        meanB=nan,
        medianB=nan,
        chroma=nan,
        hue=nan,
        meanChroma=nan,
        medianChroma=nan,
        meanHue=nan,
        medianHue=nan,
        stdL=nan,
        stdA=nan,
        stdB=nan,
        stdChroma=nan,
        stdHue=nan,
        sampleCount=0,
        effectiveSampleCount=0,
    )


def polygon_mask(
    width: int,
    height: int,
    polygon: list[tuple[float, float]] | list[list[float]],
) -> np.ndarray:
    """Boolean mask (H, W) for pixels inside the polygon."""
    mask_img = Image.new("L", (width, height), 0)
    if len(polygon) < 3:
        return np.zeros((height, width), dtype=bool)
    pts = [(float(x), float(y)) for x, y in polygon]
    ImageDraw.Draw(mask_img).polygon(pts, outline=255, fill=255)
    return np.asarray(mask_img, dtype=np.uint8) > 0


def extract_region_rgb(
    image_rgb: np.ndarray,
    polygon: list[tuple[float, float]] | list[list[float]],
) -> np.ndarray:
    """Return Nx3 uint8 RGB samples inside the polygon."""
    if image_rgb.ndim != 3 or image_rgb.shape[2] != 3:
        raise ValueError("Expected HxWx3 RGB image")
    height, width = image_rgb.shape[:2]
    mask = polygon_mask(width, height, polygon)
    return image_rgb[mask]


def _robust_keep_mask(lab: np.ndarray) -> np.ndarray:
    """Keep samples whose L* is within the [5, 95] percentile band."""
    if lab.shape[0] < 10:
        return np.ones(lab.shape[0], dtype=bool)
    l = lab[:, 0]
    lo, hi = np.percentile(l, [5.0, 95.0])
    return (l >= lo) & (l <= hi)


def summarize_region_colours(
    rgb_u8: np.ndarray,
) -> tuple[RawRegionMeasurements, DerivedRegionMeasurements]:
    """Compute raw RGB and derived LAB/LCh statistics for a pixel set."""
    if rgb_u8.size == 0:
        return _empty_raw(), _empty_derived()

    samples = np.asarray(rgb_u8, dtype=np.float64).reshape(-1, 3)
    sample_count = int(samples.shape[0])

    rgb_mean = samples.mean(axis=0)
    rgb_median = np.median(samples, axis=0)
    rgb_std = samples.std(axis=0, ddof=0)

    lab = srgb_to_lab(samples)
    lch = srgb_to_lch(samples)
    keep = _robust_keep_mask(lab)
    lab_mean_src = lab[keep]
    lch_mean_src = lch[keep]
    effective = int(lab_mean_src.shape[0])

    mean_l = float(lab_mean_src[:, 0].mean())
    mean_a = float(lab_mean_src[:, 1].mean())
    mean_b = float(lab_mean_src[:, 2].mean())
    median_l = float(np.median(lab[:, 0]))
    median_a = float(np.median(lab[:, 1]))
    median_b = float(np.median(lab[:, 2]))

    mean_chroma = float(lch_mean_src[:, 1].mean())
    median_chroma = float(np.median(lch[:, 1]))
    mean_hue = circular_mean_degrees(lch_mean_src[:, 2])
    median_hue = float(np.median(lch[:, 2]))

    # Primary chroma/hue: polar form of median LAB (robust central colour).
    chroma = float(math.hypot(median_a, median_b))
    hue = float(math.degrees(math.atan2(median_b, median_a)) % 360.0)

    raw = RawRegionMeasurements(
        sampleCount=sample_count,
        effectiveSampleCount=effective,
        rgbMean=[float(x) for x in rgb_mean],
        rgbMedian=[float(x) for x in rgb_median],
        rgbStd=[float(x) for x in rgb_std],
    )
    derived = DerivedRegionMeasurements(
        meanL=mean_l,
        medianL=median_l,
        meanA=mean_a,
        medianA=median_a,
        meanB=mean_b,
        medianB=median_b,
        chroma=chroma,
        hue=hue,
        meanChroma=mean_chroma,
        medianChroma=median_chroma,
        meanHue=mean_hue,
        medianHue=median_hue,
        stdL=float(lab[:, 0].std(ddof=0)),
        stdA=float(lab[:, 1].std(ddof=0)),
        stdB=float(lab[:, 2].std(ddof=0)),
        stdChroma=float(lch[:, 1].std(ddof=0)),
        stdHue=circular_std_degrees(lch[:, 2]),
        sampleCount=sample_count,
        effectiveSampleCount=effective,
    )
    return raw, derived


def extract_colours_for_regions(
    image_rgb: np.ndarray,
    regions: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[str]]:
    """Return (raw_measurements, derived_measurements, warnings)."""
    raw_out: list[dict[str, Any]] = []
    derived_out: list[dict[str, Any]] = []
    warnings: list[str] = []

    for region in regions:
        name = region.get("name", "unknown")
        polygon = region.get("polygon") or []
        rgb = extract_region_rgb(image_rgb, polygon)
        raw, derived = summarize_region_colours(rgb)
        raw_out.append({"name": name, **asdict(raw)})
        derived_out.append({"name": name, **asdict(derived)})
        if raw.sampleCount == 0:
            warnings.append(f"No valid pixels for region '{name}'")
        elif raw.effectiveSampleCount < max(10, int(0.5 * raw.sampleCount)):
            warnings.append(
                f"Region '{name}' lost many samples under robust L* filtering "
                f"({raw.effectiveSampleCount}/{raw.sampleCount})",
            )

    return raw_out, derived_out, warnings


def analysis_assumptions() -> dict[str, Any]:
    return {
        "version": COLOUR_ANALYSIS_VERSION,
        **COLOUR_SCIENCE_META,
        "statistics": {
            "centralTendency": "mean (robust-filtered) and median (all in-mask pixels)",
            "robustFilter": "means use L* samples within the 5th–95th percentile band",
            "chromaHuePrimary": "chroma/hue derived from median a*/b* (polar)",
            "hueAggregation": "circular mean/std for per-pixel hue distributions",
        },
    }
