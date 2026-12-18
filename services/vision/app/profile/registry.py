"""Feature registry for the personal colour feature vector.

Every derived feature is documented with name, formula, unit, source, and version.
No seasonal / beauty labels are assigned here.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

PROFILE_FEATURE_VERSION = "1.0.0"


@dataclass(frozen=True)
class FeatureSpec:
    name: str
    formula: str
    unit: str
    source: str
    version: str = PROFILE_FEATURE_VERSION


def _spec(name: str, formula: str, unit: str, source: str) -> FeatureSpec:
    return FeatureSpec(name=name, formula=formula, unit=unit, source=source)


FEATURE_REGISTRY: tuple[FeatureSpec, ...] = (
    # --- Representative skin ---
    _spec(
        "skin_L",
        "Sample-count-weighted mean of median L* over skin regions "
        "{left_cheek, right_cheek, forehead, jaw, neck}",
        "CIELAB L*",
        "derivedMeasurements[skin_regions].medianL",
    ),
    _spec(
        "skin_a",
        "Sample-count-weighted mean of median a* over skin regions",
        "CIELAB a*",
        "derivedMeasurements[skin_regions].medianA",
    ),
    _spec(
        "skin_b",
        "Sample-count-weighted mean of median b* over skin regions",
        "CIELAB b*",
        "derivedMeasurements[skin_regions].medianB",
    ),
    _spec(
        "skin_C",
        "sqrt(skin_a^2 + skin_b^2)",
        "CIELAB C*",
        "skin_a, skin_b",
    ),
    _spec(
        "skin_h",
        "atan2(skin_b, skin_a) in degrees [0, 360)",
        "degrees",
        "skin_a, skin_b",
    ),
    _spec(
        "skin_sample_count",
        "Sum of sampleCount over contributing skin regions",
        "pixels",
        "derivedMeasurements[skin_regions].sampleCount",
    ),
    # --- Hair ---
    _spec(
        "hair_L",
        "median L* of the hair region",
        "CIELAB L*",
        "derivedMeasurements[hair].medianL",
    ),
    _spec(
        "hair_a",
        "median a* of the hair region",
        "CIELAB a*",
        "derivedMeasurements[hair].medianA",
    ),
    _spec(
        "hair_b",
        "median b* of the hair region",
        "CIELAB b*",
        "derivedMeasurements[hair].medianB",
    ),
    _spec(
        "hair_C",
        "sqrt(hair_a^2 + hair_b^2)",
        "CIELAB C*",
        "hair_a, hair_b",
    ),
    _spec(
        "hair_h",
        "atan2(hair_b, hair_a) in degrees [0, 360)",
        "degrees",
        "hair_a, hair_b",
    ),
    # --- Eyes (left + right, weighted) ---
    _spec(
        "eyes_L",
        "Sample-count-weighted mean of median L* over {left_eye, right_eye}",
        "CIELAB L*",
        "derivedMeasurements[eye_regions].medianL",
    ),
    _spec(
        "eyes_a",
        "Sample-count-weighted mean of median a* over {left_eye, right_eye}",
        "CIELAB a*",
        "derivedMeasurements[eye_regions].medianA",
    ),
    _spec(
        "eyes_b",
        "Sample-count-weighted mean of median b* over {left_eye, right_eye}",
        "CIELAB b*",
        "derivedMeasurements[eye_regions].medianB",
    ),
    _spec(
        "eyes_C",
        "sqrt(eyes_a^2 + eyes_b^2)",
        "CIELAB C*",
        "eyes_a, eyes_b",
    ),
    _spec(
        "eyes_h",
        "atan2(eyes_b, eyes_a) in degrees [0, 360)",
        "degrees",
        "eyes_a, eyes_b",
    ),
    # --- Lips (upper + lower, weighted) ---
    _spec(
        "lips_L",
        "Sample-count-weighted mean of median L* over {upper_lip, lower_lip}",
        "CIELAB L*",
        "derivedMeasurements[lip_regions].medianL",
    ),
    _spec(
        "lips_a",
        "Sample-count-weighted mean of median a* over {upper_lip, lower_lip}",
        "CIELAB a*",
        "derivedMeasurements[lip_regions].medianA",
    ),
    _spec(
        "lips_b",
        "Sample-count-weighted mean of median b* over {upper_lip, lower_lip}",
        "CIELAB b*",
        "derivedMeasurements[lip_regions].medianB",
    ),
    _spec(
        "lips_C",
        "sqrt(lips_a^2 + lips_b^2)",
        "CIELAB C*",
        "lips_a, lips_b",
    ),
    _spec(
        "lips_h",
        "atan2(lips_b, lips_a) in degrees [0, 360)",
        "degrees",
        "lips_a, lips_b",
    ),
    # --- Pairwise skin/hair ---
    _spec(
        "skin_hair_deltaL",
        "ΔL* = hair_L − skin_L",
        "CIELAB ΔL*",
        "hair_L, skin_L",
    ),
    _spec(
        "skin_hair_deltaC",
        "ΔC* = hair_C − skin_C",
        "CIELAB ΔC*",
        "hair_C, skin_C",
    ),
    _spec(
        "skin_hair_deltaH",
        "Signed shortest hue difference hair_h − skin_h in (−180, 180]",
        "degrees",
        "hair_h, skin_h",
    ),
    _spec(
        "skin_hair_deltaE2000",
        "CIEDE2000(skin_Lab, hair_Lab) with kL=kC=kH=1",
        "ΔE₀₀",
        "skin_L/a/b, hair_L/a/b",
    ),
    # --- Pairwise skin/eyes ---
    _spec(
        "skin_eyes_deltaL",
        "ΔL* = eyes_L − skin_L",
        "CIELAB ΔL*",
        "eyes_L, skin_L",
    ),
    _spec(
        "skin_eyes_deltaC",
        "ΔC* = eyes_C − skin_C",
        "CIELAB ΔC*",
        "eyes_C, skin_C",
    ),
    _spec(
        "skin_eyes_deltaH",
        "Signed shortest hue difference eyes_h − skin_h in (−180, 180]",
        "degrees",
        "eyes_h, skin_h",
    ),
    _spec(
        "skin_eyes_deltaE2000",
        "CIEDE2000(skin_Lab, eyes_Lab) with kL=kC=kH=1",
        "ΔE₀₀",
        "skin_L/a/b, eyes_L/a/b",
    ),
    # --- Pairwise skin/lips ---
    _spec(
        "skin_lips_deltaL",
        "ΔL* = lips_L − skin_L",
        "CIELAB ΔL*",
        "lips_L, skin_L",
    ),
    _spec(
        "skin_lips_deltaC",
        "ΔC* = lips_C − skin_C",
        "CIELAB ΔC*",
        "lips_C, skin_C",
    ),
    _spec(
        "skin_lips_deltaH",
        "Signed shortest hue difference lips_h − skin_h in (−180, 180]",
        "degrees",
        "lips_h, skin_h",
    ),
    _spec(
        "skin_lips_deltaE2000",
        "CIEDE2000(skin_Lab, lips_Lab) with kL=kC=kH=1",
        "ΔE₀₀",
        "skin_L/a/b, lips_L/a/b",
    ),
)


FEATURE_NAMES: tuple[str, ...] = tuple(spec.name for spec in FEATURE_REGISTRY)


def registry_as_dicts() -> list[dict[str, Any]]:
    return [asdict(spec) for spec in FEATURE_REGISTRY]


def registry_by_name() -> dict[str, FeatureSpec]:
    return {spec.name: spec for spec in FEATURE_REGISTRY}
