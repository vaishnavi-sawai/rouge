"""Build a versioned personal colour feature vector from regional measurements."""

from __future__ import annotations

import math
from typing import Any

from app.profile.delta_e import (
    delta_c,
    delta_e_2000,
    delta_l,
    hue_difference_degrees,
)
from app.profile.registry import (
    FEATURE_NAMES,
    FEATURE_REGISTRY,
    PROFILE_FEATURE_VERSION,
    registry_as_dicts,
)

SKIN_REGIONS = (
    "left_cheek",
    "right_cheek",
    "forehead",
    "jaw",
    "neck",
)
EYE_REGIONS = ("left_eye", "right_eye")
LIP_REGIONS = ("upper_lip", "lower_lip")
HAIR_REGION = "hair"


def _region_map(derived: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {str(row["name"]): row for row in derived}


def _is_finite_lab(row: dict[str, Any]) -> bool:
    try:
        vals = [row["medianL"], row["medianA"], row["medianB"], row["sampleCount"]]
        return all(math.isfinite(float(v)) for v in vals) and float(row["sampleCount"]) > 0
    except (KeyError, TypeError, ValueError):
        return False


def _weighted_lab(
    rows: list[dict[str, Any]],
) -> tuple[tuple[float, float, float], int, list[str]] | None:
    """Sample-count-weighted mean of median LAB; returns (Lab, total_n, names)."""
    usable = [r for r in rows if _is_finite_lab(r)]
    if not usable:
        return None
    total_n = sum(float(r["sampleCount"]) for r in usable)
    if total_n <= 0:
        return None
    l = sum(float(r["medianL"]) * float(r["sampleCount"]) for r in usable) / total_n
    a = sum(float(r["medianA"]) * float(r["sampleCount"]) for r in usable) / total_n
    b = sum(float(r["medianB"]) * float(r["sampleCount"]) for r in usable) / total_n
    names = [str(r["name"]) for r in usable]
    return (l, a, b), int(total_n), names


def _lab_to_repr(
    lab: tuple[float, float, float],
    *,
    sample_count: int,
    source_regions: list[str],
) -> dict[str, Any]:
    l, a, b = lab
    c = math.hypot(a, b)
    h = math.degrees(math.atan2(b, a)) % 360.0
    return {
        "L": l,
        "a": a,
        "b": b,
        "C": c,
        "h": h,
        "sampleCount": sample_count,
        "sourceRegions": source_regions,
    }


def _pairwise(
    skin: tuple[float, float, float],
    other: tuple[float, float, float],
) -> dict[str, float]:
    return {
        "deltaL": delta_l(skin, other),
        "deltaC": delta_c(skin, other),
        "deltaH": hue_difference_degrees(skin, other),
        "deltaE2000": delta_e_2000(skin, other),
    }


def build_personal_colour_profile(
    derived_measurements: list[dict[str, Any]],
) -> dict[str, Any]:
    """Create representatives, relationships, and flat feature vector."""
    by_name = _region_map(derived_measurements)
    warnings: list[str] = []

    skin_rows = [by_name[n] for n in SKIN_REGIONS if n in by_name]
    skin_pack = _weighted_lab(skin_rows)
    if skin_pack is None:
        raise ValueError("Insufficient skin-region measurements for a personal profile")

    skin_lab, skin_n, skin_sources = skin_pack
    skin_repr = _lab_to_repr(skin_lab, sample_count=skin_n, source_regions=skin_sources)
    missing_skin = [n for n in SKIN_REGIONS if n not in skin_sources]
    if missing_skin:
        warnings.append(f"Skin profile missing regions: {', '.join(missing_skin)}")

    representatives: dict[str, Any] = {"skin": skin_repr}
    relationships: dict[str, Any] = {}
    features: dict[str, float] = {
        "skin_L": skin_repr["L"],
        "skin_a": skin_repr["a"],
        "skin_b": skin_repr["b"],
        "skin_C": skin_repr["C"],
        "skin_h": skin_repr["h"],
        "skin_sample_count": float(skin_n),
    }

    # Hair
    hair_row = by_name.get(HAIR_REGION)
    if hair_row and _is_finite_lab(hair_row):
        hair_lab = (
            float(hair_row["medianL"]),
            float(hair_row["medianA"]),
            float(hair_row["medianB"]),
        )
        hair_repr = _lab_to_repr(
            hair_lab,
            sample_count=int(hair_row["sampleCount"]),
            source_regions=[HAIR_REGION],
        )
        representatives["hair"] = hair_repr
        features.update(
            {
                "hair_L": hair_repr["L"],
                "hair_a": hair_repr["a"],
                "hair_b": hair_repr["b"],
                "hair_C": hair_repr["C"],
                "hair_h": hair_repr["h"],
            },
        )
        rel = _pairwise(skin_lab, hair_lab)
        relationships["skin_hair"] = rel
        features.update(
            {
                "skin_hair_deltaL": rel["deltaL"],
                "skin_hair_deltaC": rel["deltaC"],
                "skin_hair_deltaH": rel["deltaH"],
                "skin_hair_deltaE2000": rel["deltaE2000"],
            },
        )
    else:
        warnings.append("Hair representative unavailable")

    # Eyes
    eye_rows = [by_name[n] for n in EYE_REGIONS if n in by_name]
    eye_pack = _weighted_lab(eye_rows)
    if eye_pack is not None:
        eyes_lab, eyes_n, eyes_sources = eye_pack
        eyes_repr = _lab_to_repr(
            eyes_lab,
            sample_count=eyes_n,
            source_regions=eyes_sources,
        )
        representatives["eyes"] = eyes_repr
        features.update(
            {
                "eyes_L": eyes_repr["L"],
                "eyes_a": eyes_repr["a"],
                "eyes_b": eyes_repr["b"],
                "eyes_C": eyes_repr["C"],
                "eyes_h": eyes_repr["h"],
            },
        )
        rel = _pairwise(skin_lab, eyes_lab)
        relationships["skin_eyes"] = rel
        features.update(
            {
                "skin_eyes_deltaL": rel["deltaL"],
                "skin_eyes_deltaC": rel["deltaC"],
                "skin_eyes_deltaH": rel["deltaH"],
                "skin_eyes_deltaE2000": rel["deltaE2000"],
            },
        )
    else:
        warnings.append("Eyes representative unavailable")

    # Lips
    lip_rows = [by_name[n] for n in LIP_REGIONS if n in by_name]
    lip_pack = _weighted_lab(lip_rows)
    if lip_pack is not None:
        lips_lab, lips_n, lips_sources = lip_pack
        lips_repr = _lab_to_repr(
            lips_lab,
            sample_count=lips_n,
            source_regions=lips_sources,
        )
        representatives["lips"] = lips_repr
        features.update(
            {
                "lips_L": lips_repr["L"],
                "lips_a": lips_repr["a"],
                "lips_b": lips_repr["b"],
                "lips_C": lips_repr["C"],
                "lips_h": lips_repr["h"],
            },
        )
        rel = _pairwise(skin_lab, lips_lab)
        relationships["skin_lips"] = rel
        features.update(
            {
                "skin_lips_deltaL": rel["deltaL"],
                "skin_lips_deltaC": rel["deltaC"],
                "skin_lips_deltaH": rel["deltaH"],
                "skin_lips_deltaE2000": rel["deltaE2000"],
            },
        )
    else:
        warnings.append("Lips representative unavailable")

    # Ensure registry completeness: missing optional features → NaN
    for name in FEATURE_NAMES:
        if name not in features:
            features[name] = float("nan")
            warnings.append(f"Feature '{name}' not computed (missing source)")

    # Stable key order matching registry
    feature_vector = {name: float(features[name]) for name in FEATURE_NAMES}

    return {
        "version": PROFILE_FEATURE_VERSION,
        "representatives": representatives,
        "relationships": relationships,
        "featureVector": feature_vector,
        "featureRegistry": registry_as_dicts(),
        "warnings": warnings,
    }


def assert_registry_covers_vector(feature_vector: dict[str, float]) -> None:
    assert set(feature_vector.keys()) == set(FEATURE_NAMES)
    assert len(FEATURE_REGISTRY) == len(FEATURE_NAMES)
