"""Facial region definitions built exclusively from landmark index modules."""

from __future__ import annotations

from enum import Enum

from app.landmarks import indices


class FaceRegion(str, Enum):
    LEFT_CHEEK = "left_cheek"
    RIGHT_CHEEK = "right_cheek"
    FOREHEAD = "forehead"
    JAW = "jaw"
    NECK = "neck"
    LEFT_EYE = "left_eye"
    RIGHT_EYE = "right_eye"
    UPPER_LIP = "upper_lip"
    LOWER_LIP = "lower_lip"
    HAIR = "hair"


# Direct polygon regions: ordered landmark index rings (closed implicitly).
REGION_LANDMARK_POLYGONS: dict[FaceRegion, tuple[int, ...]] = {
    FaceRegion.LEFT_CHEEK: indices.LEFT_CHEEK,
    FaceRegion.RIGHT_CHEEK: indices.RIGHT_CHEEK,
    FaceRegion.FOREHEAD: indices.FOREHEAD,
    FaceRegion.JAW: indices.JAW,
    FaceRegion.LEFT_EYE: indices.LEFT_EYE,
    FaceRegion.RIGHT_EYE: indices.RIGHT_EYE,
    FaceRegion.UPPER_LIP: indices.UPPER_LIP,
    FaceRegion.LOWER_LIP: indices.LOWER_LIP,
}

# Regions that need geometric extension beyond mesh vertices.
REGION_SEED_INDICES: dict[FaceRegion, tuple[int, ...]] = {
    FaceRegion.NECK: indices.NECK_SEED,
    FaceRegion.HAIR: indices.HAIR_SEED,
}

ALL_REGIONS: tuple[FaceRegion, ...] = tuple(FaceRegion)

# How far (as a fraction of face height) to extrude neck / hair estimates.
NECK_EXTENSION_RATIO = 0.35
HAIR_EXTENSION_RATIO = 0.28
