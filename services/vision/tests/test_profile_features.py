"""Tests for every derived personal-colour feature."""

from __future__ import annotations

import math

import pytest

from app.profile.delta_e import delta_c, delta_e_2000, delta_l, hue_difference_degrees
from app.profile.features import build_personal_colour_profile
from app.profile.registry import FEATURE_NAMES, FEATURE_REGISTRY, registry_by_name


def _region(
    name: str,
    *,
    l: float,
    a: float,
    b: float,
    n: int = 100,
) -> dict:
    c = math.hypot(a, b)
    h = math.degrees(math.atan2(b, a)) % 360.0
    return {
        "name": name,
        "medianL": l,
        "medianA": a,
        "medianB": b,
        "meanL": l,
        "meanA": a,
        "meanB": b,
        "chroma": c,
        "hue": h,
        "sampleCount": n,
        "effectiveSampleCount": n,
        "stdL": 0.0,
        "stdA": 0.0,
        "stdB": 0.0,
        "stdChroma": 0.0,
        "stdHue": 0.0,
        "meanChroma": c,
        "medianChroma": c,
        "meanHue": h,
        "medianHue": h,
    }


def _fixture_measurements() -> list[dict]:
    # Distinct LAB values so formulas are checkable.
    return [
        _region("left_cheek", l=60.0, a=15.0, b=20.0, n=100),
        _region("right_cheek", l=62.0, a=17.0, b=22.0, n=100),
        _region("forehead", l=64.0, a=14.0, b=18.0, n=200),
        _region("jaw", l=58.0, a=16.0, b=19.0, n=50),
        _region("neck", l=56.0, a=12.0, b=16.0, n=50),
        _region("hair", l=25.0, a=8.0, b=12.0, n=300),
        _region("left_eye", l=35.0, a=-5.0, b=-10.0, n=40),
        _region("right_eye", l=37.0, a=-3.0, b=-8.0, n=60),
        _region("upper_lip", l=45.0, a=30.0, b=15.0, n=80),
        _region("lower_lip", l=43.0, a=28.0, b=14.0, n=120),
    ]


@pytest.fixture
def profile() -> dict:
    return build_personal_colour_profile(_fixture_measurements())


def test_registry_documents_every_feature() -> None:
    assert len(FEATURE_REGISTRY) == len(FEATURE_NAMES)
    by_name = registry_by_name()
    for name in FEATURE_NAMES:
        spec = by_name[name]
        assert spec.name == name
        assert spec.formula
        assert spec.unit
        assert spec.source
        assert spec.version == "1.0.0"


def test_feature_vector_contains_every_registry_feature(profile: dict) -> None:
    vector = profile["featureVector"]
    assert set(vector.keys()) == set(FEATURE_NAMES)
    for name in FEATURE_NAMES:
        assert math.isfinite(vector[name])


def test_skin_features(profile: dict) -> None:
    # Weighted by sample counts: 100+100+200+50+50 = 500
    # L = (60*100 + 62*100 + 64*200 + 58*50 + 56*50) / 500
    expected_l = (60 * 100 + 62 * 100 + 64 * 200 + 58 * 50 + 56 * 50) / 500
    expected_a = (15 * 100 + 17 * 100 + 14 * 200 + 16 * 50 + 12 * 50) / 500
    expected_b = (20 * 100 + 22 * 100 + 18 * 200 + 19 * 50 + 16 * 50) / 500
    fv = profile["featureVector"]
    assert fv["skin_L"] == pytest.approx(expected_l)
    assert fv["skin_a"] == pytest.approx(expected_a)
    assert fv["skin_b"] == pytest.approx(expected_b)
    assert fv["skin_C"] == pytest.approx(math.hypot(expected_a, expected_b))
    assert fv["skin_h"] == pytest.approx(
        math.degrees(math.atan2(expected_b, expected_a)) % 360.0,
    )
    assert fv["skin_sample_count"] == pytest.approx(500.0)
    assert set(profile["representatives"]["skin"]["sourceRegions"]) == {
        "left_cheek",
        "right_cheek",
        "forehead",
        "jaw",
        "neck",
    }


def test_hair_features(profile: dict) -> None:
    fv = profile["featureVector"]
    assert fv["hair_L"] == pytest.approx(25.0)
    assert fv["hair_a"] == pytest.approx(8.0)
    assert fv["hair_b"] == pytest.approx(12.0)
    assert fv["hair_C"] == pytest.approx(math.hypot(8.0, 12.0))
    assert fv["hair_h"] == pytest.approx(math.degrees(math.atan2(12.0, 8.0)) % 360.0)


def test_eyes_features(profile: dict) -> None:
    # n = 40+60=100
    expected_l = (35 * 40 + 37 * 60) / 100
    expected_a = (-5 * 40 + -3 * 60) / 100
    expected_b = (-10 * 40 + -8 * 60) / 100
    fv = profile["featureVector"]
    assert fv["eyes_L"] == pytest.approx(expected_l)
    assert fv["eyes_a"] == pytest.approx(expected_a)
    assert fv["eyes_b"] == pytest.approx(expected_b)
    assert fv["eyes_C"] == pytest.approx(math.hypot(expected_a, expected_b))
    assert fv["eyes_h"] == pytest.approx(
        math.degrees(math.atan2(expected_b, expected_a)) % 360.0,
    )


def test_lips_features(profile: dict) -> None:
    expected_l = (45 * 80 + 43 * 120) / 200
    expected_a = (30 * 80 + 28 * 120) / 200
    expected_b = (15 * 80 + 14 * 120) / 200
    fv = profile["featureVector"]
    assert fv["lips_L"] == pytest.approx(expected_l)
    assert fv["lips_a"] == pytest.approx(expected_a)
    assert fv["lips_b"] == pytest.approx(expected_b)
    assert fv["lips_C"] == pytest.approx(math.hypot(expected_a, expected_b))
    assert fv["lips_h"] == pytest.approx(
        math.degrees(math.atan2(expected_b, expected_a)) % 360.0,
    )


def _skin_lab(profile: dict) -> tuple[float, float, float]:
    s = profile["representatives"]["skin"]
    return (s["L"], s["a"], s["b"])


def test_skin_hair_pairwise_features(profile: dict) -> None:
    skin = _skin_lab(profile)
    hair = (
        profile["featureVector"]["hair_L"],
        profile["featureVector"]["hair_a"],
        profile["featureVector"]["hair_b"],
    )
    fv = profile["featureVector"]
    assert fv["skin_hair_deltaL"] == pytest.approx(delta_l(skin, hair))
    assert fv["skin_hair_deltaC"] == pytest.approx(delta_c(skin, hair))
    assert fv["skin_hair_deltaH"] == pytest.approx(hue_difference_degrees(skin, hair))
    assert fv["skin_hair_deltaE2000"] == pytest.approx(delta_e_2000(skin, hair))
    rel = profile["relationships"]["skin_hair"]
    assert rel["deltaE2000"] == pytest.approx(fv["skin_hair_deltaE2000"])


def test_skin_eyes_pairwise_features(profile: dict) -> None:
    skin = _skin_lab(profile)
    eyes = (
        profile["featureVector"]["eyes_L"],
        profile["featureVector"]["eyes_a"],
        profile["featureVector"]["eyes_b"],
    )
    fv = profile["featureVector"]
    assert fv["skin_eyes_deltaL"] == pytest.approx(delta_l(skin, eyes))
    assert fv["skin_eyes_deltaC"] == pytest.approx(delta_c(skin, eyes))
    assert fv["skin_eyes_deltaH"] == pytest.approx(hue_difference_degrees(skin, eyes))
    assert fv["skin_eyes_deltaE2000"] == pytest.approx(delta_e_2000(skin, eyes))


def test_skin_lips_pairwise_features(profile: dict) -> None:
    skin = _skin_lab(profile)
    lips = (
        profile["featureVector"]["lips_L"],
        profile["featureVector"]["lips_a"],
        profile["featureVector"]["lips_b"],
    )
    fv = profile["featureVector"]
    assert fv["skin_lips_deltaL"] == pytest.approx(delta_l(skin, lips))
    assert fv["skin_lips_deltaC"] == pytest.approx(delta_c(skin, lips))
    assert fv["skin_lips_deltaH"] == pytest.approx(hue_difference_degrees(skin, lips))
    assert fv["skin_lips_deltaE2000"] == pytest.approx(delta_e_2000(skin, lips))


def test_missing_optional_regions_yield_nan_features() -> None:
    # Skin only — hair/eyes/lips features become NaN
    derived = [
        _region("left_cheek", l=60.0, a=15.0, b=20.0, n=100),
        _region("forehead", l=62.0, a=14.0, b=18.0, n=100),
    ]
    profile = build_personal_colour_profile(derived)
    fv = profile["featureVector"]
    assert math.isfinite(fv["skin_L"])
    assert math.isnan(fv["hair_L"])
    assert math.isnan(fv["eyes_L"])
    assert math.isnan(fv["lips_L"])
    assert math.isnan(fv["skin_hair_deltaE2000"])
    assert any("Hair" in w for w in profile["warnings"])


def test_insufficient_skin_raises() -> None:
    with pytest.raises(ValueError, match="Insufficient skin"):
        build_personal_colour_profile([_region("hair", l=20.0, a=1.0, b=2.0, n=10)])
