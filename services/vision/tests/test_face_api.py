"""API behaviour tests for face analysis endpoints (detector mocked)."""

from __future__ import annotations

from typing import Any

import numpy as np
from fastapi.testclient import TestClient

from app.face.detector import FaceDetectionResult
from app.face.geometry import LandmarkPoint
from app.landmarks import indices
from app.main import app


client = TestClient(app)


def _fake_landmarks() -> list[LandmarkPoint]:
    points: list[LandmarkPoint] = []
    for i in range(478):
        points.append(LandmarkPoint(index=i, x=50 + (i % 20), y=40 + (i // 20), z=0))
    points[indices.FOREHEAD_CENTER] = LandmarkPoint(indices.FOREHEAD_CENTER, 100, 30, 0)
    points[indices.CHIN] = LandmarkPoint(indices.CHIN, 100, 210, 0)
    return points


def test_health() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["service"] == "vision"


def test_analyze_face_requires_photo_id_and_image(monkeypatch: Any) -> None:
    response = client.post("/analyze/face", data={})
    assert response.status_code == 422


def test_analyze_face_with_mocked_detector(monkeypatch: Any) -> None:
    import base64

    png_1x1 = base64.b64decode(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    )

    def fake_detect(image_rgb: np.ndarray) -> FaceDetectionResult:
        assert image_rgb.ndim == 3
        return FaceDetectionResult(
            confidence=0.91,
            landmarks=_fake_landmarks(),
            warnings=[],
        )

    stored: dict[str, Any] = {}

    def fake_upsert(**kwargs: Any) -> dict[str, Any]:
        stored.update(kwargs)
        return {
            "id": "fa_test",
            "photoId": kwargs["photo_id"],
            "detectionConfidence": kwargs["detection_confidence"],
            "landmarks": kwargs["landmarks"],
            "regions": kwargs["regions"],
            "warnings": kwargs["warnings"],
            "imageWidth": kwargs["image_width"],
            "imageHeight": kwargs["image_height"],
            "createdAt": "2026-09-04T00:00:00+00:00",
        }

    monkeypatch.setattr("app.face.service.detect_face_landmarks", fake_detect)
    monkeypatch.setattr("app.face.repository.upsert_face_analysis", fake_upsert)

    response = client.post(
        "/analyze/face",
        data={"photoId": "photo_123"},
        files={"file": ("face.png", png_1x1, "image/png")},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["photoId"] == "photo_123"
    assert body["detectionConfidence"] == 0.91
    assert len(body["landmarks"]) == 478
    assert len(body["regions"]) >= 8
    region_names = {r["name"] for r in body["regions"]}
    assert "left_cheek" in region_names
    assert "hair" in region_names
    assert stored["photo_id"] == "photo_123"


def test_get_analysis_not_found(monkeypatch: Any) -> None:
    monkeypatch.setattr(
        "app.face.repository.get_face_analysis_by_photo_id",
        lambda _photo_id: None,
    )
    response = client.get("/analyses/missing")
    assert response.status_code == 404


def test_get_analysis_ok(monkeypatch: Any) -> None:
    payload = {
        "id": "fa_1",
        "photoId": "photo_1",
        "detectionConfidence": 0.88,
        "landmarks": [{"index": 0, "x": 1, "y": 2, "z": 0}],
        "regions": [{"name": "forehead", "polygon": [[1, 2], [3, 4], [5, 6]]}],
        "warnings": [],
        "imageWidth": 100,
        "imageHeight": 120,
        "createdAt": "2026-09-04T00:00:00+00:00",
    }
    monkeypatch.setattr(
        "app.face.repository.get_face_analysis_by_photo_id",
        lambda photo_id: payload if photo_id == "photo_1" else None,
    )
    response = client.get("/analyses/photo_1")
    assert response.status_code == 200
    assert response.json()["detectionConfidence"] == 0.88
    assert response.json()["regions"][0]["name"] == "forehead"
