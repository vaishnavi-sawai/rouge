"""Orchestrate face landmark detection, region masks, and persistence."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Callable

import numpy as np
from PIL import Image

from app.face.detector import FaceDetectionResult, detect_face_landmarks
from app.face.geometry import build_region_polygons
from app.face import repository


DetectFn = Callable[[np.ndarray], FaceDetectionResult]


def load_rgb_image(source: Path | bytes) -> tuple[np.ndarray, int, int]:
    if isinstance(source, bytes):
        from io import BytesIO

        image = Image.open(BytesIO(source))
    else:
        image = Image.open(source)

    image = image.convert("RGB")
    width, height = image.size
    array = np.asarray(image, dtype=np.uint8)
    return array, width, height


def analyze_face_image(
    *,
    photo_id: str,
    image_source: Path | bytes,
    detect: DetectFn | None = None,
    persist: bool = True,
) -> dict[str, Any]:
    image_rgb, width, height = load_rgb_image(image_source)
    detection = (detect or detect_face_landmarks)(image_rgb)

    warnings = list(detection.warnings)
    regions: list[dict[str, Any]] = []
    landmarks_payload = [
        {"index": lm.index, "x": lm.x, "y": lm.y, "z": lm.z}
        for lm in detection.landmarks
    ]

    if detection.landmarks:
        region_models, region_warnings = build_region_polygons(detection.landmarks)
        warnings.extend(region_warnings)
        regions = [
            {
                "name": region.name.value,
                "polygon": [[x, y] for x, y in region.polygon],
            }
            for region in region_models
        ]
    else:
        warnings.append("Skipped region generation because no landmarks were found")

    if not persist:
        return {
            "id": "ephemeral",
            "photoId": photo_id,
            "detectionConfidence": detection.confidence,
            "landmarks": landmarks_payload,
            "regions": regions,
            "warnings": warnings,
            "imageWidth": width,
            "imageHeight": height,
            "createdAt": "",
        }

    return repository.upsert_face_analysis(
        photo_id=photo_id,
        detection_confidence=detection.confidence,
        landmarks=landmarks_payload,
        regions=regions,
        warnings=warnings,
        image_width=width,
        image_height=height,
    )


def get_analysis(photo_id: str) -> dict[str, Any] | None:
    return repository.get_face_analysis_by_photo_id(photo_id)
