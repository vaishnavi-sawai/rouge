"""Tests for facial region polygon generation."""

from __future__ import annotations

from app.face.geometry import LandmarkPoint, build_region_polygons
from app.landmarks.regions import ALL_REGIONS, REGION_LANDMARK_POLYGONS, FaceRegion
from app.landmarks import indices


def _synthetic_landmarks(count: int = 478) -> list[LandmarkPoint]:
    """Create a coarse face-like landmark cloud covering required indices."""
    points: dict[int, LandmarkPoint] = {}

    # Place every referenced index somewhere plausible in a 200x260 canvas.
    referenced: set[int] = set()
    for ring in REGION_LANDMARK_POLYGONS.values():
        referenced.update(ring)
    referenced.update(indices.NECK_SEED)
    referenced.update(indices.HAIR_SEED)
    referenced.update(
        {
            indices.FOREHEAD_CENTER,
            indices.CHIN,
            indices.NOSE_TIP,
        },
    )

    for idx in range(count):
        # Default grid placement
        x = 40 + (idx % 40) * 3.0
        y = 20 + (idx // 40) * 4.0
        points[idx] = LandmarkPoint(index=idx, x=x, y=y, z=0.0)

    # Override key anchors for stable geometry.
    points[indices.FOREHEAD_CENTER] = LandmarkPoint(indices.FOREHEAD_CENTER, 100, 40, 0)
    points[indices.CHIN] = LandmarkPoint(indices.CHIN, 100, 220, 0)
    points[indices.NOSE_TIP] = LandmarkPoint(indices.NOSE_TIP, 100, 130, 0)

    for i, idx in enumerate(indices.LEFT_CHEEK):
        points[idx] = LandmarkPoint(idx, 55 + i * 1.5, 140 + (i % 5), 0)
    for i, idx in enumerate(indices.RIGHT_CHEEK):
        points[idx] = LandmarkPoint(idx, 130 + i * 1.5, 140 + (i % 5), 0)

    return [points[i] for i in range(count)]


def test_all_regions_are_defined() -> None:
    expected = {
        "left_cheek",
        "right_cheek",
        "forehead",
        "jaw",
        "neck",
        "left_eye",
        "right_eye",
        "upper_lip",
        "lower_lip",
        "hair",
    }
    assert {region.value for region in ALL_REGIONS} == expected


def test_region_polygons_are_built_for_all_regions() -> None:
    landmarks = _synthetic_landmarks()
    regions, warnings = build_region_polygons(landmarks)

    names = {region.name for region in regions}
    assert names == set(ALL_REGIONS)
    for region in regions:
        assert len(region.polygon) >= 3
        for x, y in region.polygon:
            assert isinstance(x, float) or isinstance(x, int)
            assert isinstance(y, float) or isinstance(y, int)

    # Neck / hair are estimated → warnings expected.
    assert any("Neck region is estimated" in w for w in warnings)
    assert any("Hair region is estimated" in w for w in warnings)


def test_region_definitions_only_reference_index_module_values() -> None:
    """Ensure polygon rings come from the dedicated indices module tuples."""
    assert REGION_LANDMARK_POLYGONS[FaceRegion.LEFT_EYE] is indices.LEFT_EYE
    assert REGION_LANDMARK_POLYGONS[FaceRegion.RIGHT_EYE] is indices.RIGHT_EYE
    assert REGION_LANDMARK_POLYGONS[FaceRegion.UPPER_LIP] is indices.UPPER_LIP
    assert REGION_LANDMARK_POLYGONS[FaceRegion.LOWER_LIP] is indices.LOWER_LIP


def test_missing_landmarks_emit_warnings() -> None:
    sparse = [
        LandmarkPoint(indices.FOREHEAD_CENTER, 100, 40, 0),
        LandmarkPoint(indices.CHIN, 100, 220, 0),
    ]
    regions, warnings = build_region_polygons(sparse)
    assert len(regions) < len(ALL_REGIONS)
    assert any("Insufficient landmarks" in w or "was not generated" in w for w in warnings)
