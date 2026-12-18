"""Tests for region colour extraction and statistics."""

from __future__ import annotations

import numpy as np

from app.colour.extract import (
    COLOUR_ANALYSIS_VERSION,
    extract_colours_for_regions,
    extract_region_rgb,
    summarize_region_colours,
)


def test_extract_region_rgb_counts_interior_pixels() -> None:
    image = np.zeros((10, 10, 3), dtype=np.uint8)
    image[:, :] = (10, 20, 30)
    image[2:8, 2:8] = (200, 100, 50)
    polygon = [[2, 2], [7, 2], [7, 7], [2, 7]]
    samples = extract_region_rgb(image, polygon)
    assert samples.shape[0] >= 16
    assert samples.shape[1] == 3


def test_summarize_uniform_patch_values() -> None:
    rgb = np.full((50, 3), 128, dtype=np.uint8)
    raw, derived = summarize_region_colours(rgb)
    assert raw.sampleCount == 50
    assert derived.sampleCount == 50
    assert abs(derived.meanL - derived.medianL) < 1e-9
    assert derived.stdA < 1e-9
    assert derived.stdB < 1e-9
    assert derived.chroma >= 0.0
    assert 0.0 <= derived.hue < 360.0


def test_extract_colours_for_regions_separates_raw_and_derived() -> None:
    image = np.zeros((20, 20, 3), dtype=np.uint8)
    image[5:15, 5:15] = (220, 180, 160)
    regions = [
        {
            "name": "left_cheek",
            "polygon": [[5, 5], [14, 5], [14, 14], [5, 14]],
        },
    ]
    raw, derived, warnings = extract_colours_for_regions(image, regions)
    assert len(raw) == 1
    assert len(derived) == 1
    assert raw[0]["name"] == "left_cheek"
    assert "rgbMean" in raw[0]
    assert "meanL" in derived[0]
    assert "medianL" in derived[0]
    assert "meanA" in derived[0]
    assert "medianA" in derived[0]
    assert "meanB" in derived[0]
    assert "medianB" in derived[0]
    assert "chroma" in derived[0]
    assert "hue" in derived[0]
    assert "stdL" in derived[0]
    assert "sampleCount" in derived[0]
    assert COLOUR_ANALYSIS_VERSION == "1.0.0"
    assert isinstance(warnings, list)


def test_empty_region_yields_zero_samples() -> None:
    image = np.zeros((8, 8, 3), dtype=np.uint8)
    raw, derived, warnings = extract_colours_for_regions(
        image,
        [{"name": "hair", "polygon": [[1, 1], [2, 1]]}],
    )
    assert raw[0]["sampleCount"] == 0
    assert derived[0]["sampleCount"] == 0
    assert any("No valid pixels" in w for w in warnings)
