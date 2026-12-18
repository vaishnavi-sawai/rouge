"""API tests for personal colour profile endpoints."""

from __future__ import annotations

from typing import Any

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _colour_analysis_payload() -> dict[str, Any]:
    def row(name: str, l: float, a: float, b: float, n: int = 50) -> dict[str, Any]:
        return {
            "name": name,
            "medianL": l,
            "medianA": a,
            "medianB": b,
            "sampleCount": n,
            "effectiveSampleCount": n,
            "meanL": l,
            "meanA": a,
            "meanB": b,
            "chroma": (a * a + b * b) ** 0.5,
            "hue": 0.0,
            "stdL": 0.0,
            "stdA": 0.0,
            "stdB": 0.0,
            "stdChroma": 0.0,
            "stdHue": 0.0,
            "meanChroma": 0.0,
            "medianChroma": 0.0,
            "meanHue": 0.0,
            "medianHue": 0.0,
        }

    return {
        "id": "ca_1",
        "derivedMeasurements": [
            row("left_cheek", 60, 15, 20),
            row("right_cheek", 61, 16, 21),
            row("forehead", 62, 14, 19),
            row("jaw", 59, 15, 18),
            row("neck", 58, 13, 17),
            row("hair", 20, 5, 8),
            row("left_eye", 30, -4, -9),
            row("right_eye", 32, -2, -7),
            row("upper_lip", 40, 25, 12),
            row("lower_lip", 42, 27, 13),
        ],
    }


def test_analyze_profile_requires_colour_analysis(monkeypatch: Any) -> None:
    monkeypatch.setattr(
        "app.colour.repository.get_colour_analysis_by_photo_id",
        lambda _photo_id, version="1.0.0": None,
    )
    response = client.post("/analyze/profile", data={"photoId": "p1"})
    assert response.status_code == 400
    assert "Colour analysis" in response.json()["detail"]


def test_analyze_profile_success(monkeypatch: Any) -> None:
    monkeypatch.setattr(
        "app.colour.repository.get_colour_analysis_by_photo_id",
        lambda _photo_id, version="1.0.0": _colour_analysis_payload(),
    )

    def fake_upsert(**kwargs: Any) -> dict[str, Any]:
        return {
            "id": "pcp_1",
            "photoId": kwargs["photo_id"],
            "colourAnalysisId": kwargs["colour_analysis_id"],
            "version": kwargs["version"],
            "representatives": kwargs["representatives"],
            "relationships": kwargs["relationships"],
            "featureVector": kwargs["feature_vector"],
            "featureRegistry": kwargs["feature_registry"],
            "warnings": kwargs["warnings"],
            "createdAt": "2026-09-05T00:00:00+00:00",
        }

    monkeypatch.setattr(
        "app.profile.repository.upsert_personal_colour_profile",
        fake_upsert,
    )

    response = client.post("/analyze/profile", data={"photoId": "photo_1"})
    assert response.status_code == 200
    body = response.json()
    assert body["version"] == "1.0.0"
    assert "skin" in body["representatives"]
    assert "skin_hair" in body["relationships"]
    assert "skin_L" in body["featureVector"]
    assert "skin_hair_deltaE2000" in body["featureVector"]
    assert any(f["name"] == "skin_L" for f in body["featureRegistry"])


def test_get_profile_not_found(monkeypatch: Any) -> None:
    monkeypatch.setattr(
        "app.profile.repository.get_personal_colour_profile",
        lambda _photo_id, version="1.0.0": None,
    )
    assert client.get("/profiles/missing").status_code == 404


def test_feature_registry_endpoint() -> None:
    response = client.get("/feature-registry")
    assert response.status_code == 200
    body = response.json()
    assert body["version"] == "1.0.0"
    names = {f["name"] for f in body["features"]}
    assert "skin_L" in names
    assert "skin_lips_deltaE2000" in names
    for feature in body["features"]:
        assert {"name", "formula", "unit", "source", "version"} <= set(feature.keys())
