"""Build pixel-space region polygons from Face Mesh landmarks."""

from __future__ import annotations

from dataclasses import dataclass

from app.landmarks import indices
from app.landmarks.regions import (
    ALL_REGIONS,
    HAIR_EXTENSION_RATIO,
    NECK_EXTENSION_RATIO,
    REGION_LANDMARK_POLYGONS,
    REGION_SEED_INDICES,
    FaceRegion,
)


@dataclass(frozen=True)
class LandmarkPoint:
    index: int
    x: float
    y: float
    z: float


@dataclass(frozen=True)
class RegionPolygon:
    name: FaceRegion
    polygon: list[tuple[float, float]]


def _point_map(landmarks: list[LandmarkPoint]) -> dict[int, LandmarkPoint]:
    return {lm.index: lm for lm in landmarks}


def _ring_from_indices(
    index_ring: tuple[int, ...],
    points: dict[int, LandmarkPoint],
) -> list[tuple[float, float]]:
    ring: list[tuple[float, float]] = []
    for idx in index_ring:
        lm = points.get(idx)
        if lm is None:
            continue
        ring.append((lm.x, lm.y))
    return ring


def _face_height(points: dict[int, LandmarkPoint]) -> float:
    top = points.get(indices.FOREHEAD_CENTER)
    chin = points.get(indices.CHIN)
    if top is None or chin is None:
        ys = [p.y for p in points.values()]
        return max(ys) - min(ys) if ys else 1.0
    return abs(chin.y - top.y)


def _extend_neck(
    points: dict[int, LandmarkPoint],
) -> list[tuple[float, float]]:
    seeds = _ring_from_indices(REGION_SEED_INDICES[FaceRegion.NECK], points)
    if len(seeds) < 3:
        return seeds

    height = _face_height(points)
    extension = height * NECK_EXTENSION_RATIO
    # Jaw seeds left→right by x, then extend downward and close.
    ordered = sorted(seeds, key=lambda p: p[0])
    lower = [(x, y + extension) for x, y in reversed(ordered)]
    return ordered + lower


def _extend_hair(
    points: dict[int, LandmarkPoint],
) -> list[tuple[float, float]]:
    seeds = _ring_from_indices(REGION_SEED_INDICES[FaceRegion.HAIR], points)
    if len(seeds) < 3:
        return seeds

    height = _face_height(points)
    extension = height * HAIR_EXTENSION_RATIO
    ordered = sorted(seeds, key=lambda p: p[0])
    upper = [(x, y - extension) for x, y in reversed(ordered)]
    return ordered + upper


def build_region_polygons(
    landmarks: list[LandmarkPoint],
) -> tuple[list[RegionPolygon], list[str]]:
    """Return polygons for every configured face region plus warnings."""
    points = _point_map(landmarks)
    regions: list[RegionPolygon] = []
    warnings: list[str] = []

    for region, index_ring in REGION_LANDMARK_POLYGONS.items():
        polygon = _ring_from_indices(index_ring, points)
        if len(polygon) < 3:
            warnings.append(f"Insufficient landmarks for region '{region.value}'")
            continue
        regions.append(RegionPolygon(name=region, polygon=polygon))

    neck = _extend_neck(points)
    if len(neck) >= 3:
        regions.append(RegionPolygon(name=FaceRegion.NECK, polygon=neck))
        warnings.append(
            "Neck region is estimated by extending jaw landmarks downward",
        )
    else:
        warnings.append("Could not estimate neck region")

    hair = _extend_hair(points)
    if len(hair) >= 3:
        regions.append(RegionPolygon(name=FaceRegion.HAIR, polygon=hair))
        warnings.append(
            "Hair region is estimated by extending forehead landmarks upward",
        )
    else:
        warnings.append("Could not estimate hair region")

    missing = {r for r in ALL_REGIONS} - {r.name for r in regions}
    for region in sorted(missing, key=lambda r: r.value):
        warnings.append(f"Region '{region.value}' was not generated")

    return regions, warnings
