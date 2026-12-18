"""MediaPipe Face Landmarker wrapper."""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import mediapipe as mp
import numpy as np
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision as mp_vision

from app.face.geometry import LandmarkPoint


@dataclass(frozen=True)
class FaceDetectionResult:
    confidence: float
    landmarks: list[LandmarkPoint]
    warnings: list[str]


def default_model_path() -> Path:
    configured = os.getenv("FACE_LANDMARKER_MODEL_PATH")
    if configured:
        return Path(configured)
    return Path(__file__).resolve().parent.parent / "models" / "face_landmarker.task"


@lru_cache(maxsize=1)
def get_landmarker() -> mp_vision.FaceLandmarker:
    model_path = default_model_path()
    if not model_path.is_file():
        raise FileNotFoundError(
            f"Face Landmarker model not found at {model_path}. "
            "Run scripts/download_face_landmarker.sh or set FACE_LANDMARKER_MODEL_PATH.",
        )

    options = mp_vision.FaceLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=str(model_path)),
        running_mode=mp_vision.RunningMode.IMAGE,
        num_faces=1,
        output_face_blendshapes=False,
        output_facial_transformation_matrixes=False,
    )
    return mp_vision.FaceLandmarker.create_from_options(options)


def detect_face_landmarks(
    image_rgb: np.ndarray,
    *,
    landmarker: mp_vision.FaceLandmarker | None = None,
) -> FaceDetectionResult:
    """Run Face Landmarker on an RGB uint8 image array (H, W, 3)."""
    if image_rgb.ndim != 3 or image_rgb.shape[2] != 3:
        raise ValueError("Expected RGB image with shape (H, W, 3)")

    height, width = image_rgb.shape[:2]
    detector = landmarker or get_landmarker()
    mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)
    result = detector.detect(mp_image)

    warnings: list[str] = []
    if not result.face_landmarks:
        return FaceDetectionResult(
            confidence=0.0,
            landmarks=[],
            warnings=["No face detected"],
        )

    if len(result.face_landmarks) > 1:
        warnings.append("Multiple faces detected; using the first face only")

    face = result.face_landmarks[0]
    expected = 478
    confidence = min(1.0, len(face) / expected)
    if len(face) < 468:
        warnings.append(
            f"Incomplete landmark set ({len(face)} points); expected at least 468",
        )

    landmarks = [
        LandmarkPoint(
            index=i,
            x=float(lm.x) * width,
            y=float(lm.y) * height,
            z=float(lm.z) * width,
        )
        for i, lm in enumerate(face)
    ]

    return FaceDetectionResult(
        confidence=confidence,
        landmarks=landmarks,
        warnings=warnings,
    )
