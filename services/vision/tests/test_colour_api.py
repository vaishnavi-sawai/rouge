"""API behaviour for colour analysis endpoints."""

from __future__ import annotations

import base64
from typing import Any

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

PNG_1X1 = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)


def test_analyze_colour_requires_face_analysis(monkeypatch: Any) -> None:
    monkeypatch.setattr(
        "app.face.repository.get_face_analysis_by_photo_id",
        lambda _photo_id: None,
    )
    response = client.post(
        "/analyze/colour",
        data={"photoId": "photo_x"},
        files={"file": ("x.png", PNG_1X1, "image/png")},
    )
    assert response.status_code == 400
    assert "Face analysis" in response.json()["detail"]


def test_analyze_colour_success(monkeypatch: Any) -> None:
    monkeypatch.setattr(
        "app.face.repository.get_face_analysis_by_photo_id",
        lambda _photo_id: {
            "id": "fa_1",
            "regions": [
                {
                    "name": "forehead",
                    "polygon": [[0, 0], [1, 0], [1, 1], [0, 1]],
                },
            ],
        },
    )

    def fake_upsert(**kwargs: Any) -> dict[str, Any]:
        return {
            "id": "ca_1",
            "photoId": kwargs["photo_id"],
            "faceAnalysisId": kwargs["face_analysis_id"],
            "version": kwargs["version"],
            "assumptions": kwargs["assumptions"],
            "rawMeasurements": kwargs["raw_measurements"],
            "derivedMeasurements": kwargs["derived_measurements"],
            "warnings": kwargs["warnings"],
            "createdAt": "2026-09-05T00:00:00+00:00",
        }

    monkeypatch.setattr("app.colour.repository.upsert_colour_analysis", fake_upsert)

    response = client.post(
        "/analyze/colour",
        data={"photoId": "photo_1"},
        files={"file": ("x.png", PNG_1X1, "image/png")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["version"] == "1.0.0"
    assert body["photoId"] == "photo_1"
    assert "rawMeasurements" in body
    assert "derivedMeasurements" in body
    assert body["assumptions"]["illuminant"] == "CIE D65"
    assert "rgbEncoding" in body["assumptions"]
    derived = body["derivedMeasurements"][0]
    assert "meanL" in derived
    assert "medianL" in derived
    assert "chroma" in derived
    assert "hue" in derived
    assert "sampleCount" in derived


def test_get_colours_not_found(monkeypatch: Any) -> None:
    monkeypatch.setattr(
        "app.colour.repository.get_colour_analysis_by_photo_id",
        lambda _photo_id, version="1.0.0": None,
    )
    response = client.get("/colours/missing")
    assert response.status_code == 404
