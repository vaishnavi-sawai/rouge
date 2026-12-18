"""Orchestrate quantitative colour extraction for facial regions."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from app.colour.extract import (
    COLOUR_ANALYSIS_VERSION,
    analysis_assumptions,
    extract_colours_for_regions,
)
from app.colour import repository as colour_repository
from app.face import repository as face_repository
from app.face.service import load_rgb_image


def analyze_colours(
    *,
    photo_id: str,
    image_source: Path | bytes,
    persist: bool = True,
    regions: list[dict[str, Any]] | None = None,
    face_analysis_id: str | None = None,
) -> dict[str, Any]:
    image_rgb, _width, _height = load_rgb_image(image_source)

    resolved_face_id = face_analysis_id
    resolved_regions = regions
    if resolved_regions is None:
        face = face_repository.get_face_analysis_by_photo_id(photo_id)
        if face is None:
            raise ValueError(
                "Face analysis not found for photo; run /analyze/face first",
            )
        resolved_regions = face["regions"]
        resolved_face_id = face["id"]

    if not resolved_regions:
        raise ValueError("No facial regions available for colour extraction")

    raw, derived, warnings = extract_colours_for_regions(image_rgb, resolved_regions)
    assumptions = analysis_assumptions()

    if not persist:
        return {
            "id": "ephemeral",
            "photoId": photo_id,
            "faceAnalysisId": resolved_face_id,
            "version": COLOUR_ANALYSIS_VERSION,
            "assumptions": assumptions,
            "rawMeasurements": raw,
            "derivedMeasurements": derived,
            "warnings": warnings,
            "createdAt": "",
        }

    return colour_repository.upsert_colour_analysis(
        photo_id=photo_id,
        face_analysis_id=resolved_face_id,
        version=COLOUR_ANALYSIS_VERSION,
        assumptions=assumptions,
        raw_measurements=raw,
        derived_measurements=derived,
        warnings=warnings,
    )


def get_colour_analysis(photo_id: str) -> dict[str, Any] | None:
    return colour_repository.get_colour_analysis_by_photo_id(photo_id)
