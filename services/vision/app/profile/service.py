"""Orchestrate personal colour profile creation from stored colour analysis."""

from __future__ import annotations

from typing import Any

from app.colour import repository as colour_repository
from app.profile.features import build_personal_colour_profile
from app.profile.registry import PROFILE_FEATURE_VERSION
from app.profile import repository as profile_repository


def build_and_store_profile(
    *,
    photo_id: str,
    persist: bool = True,
    colour_analysis: dict[str, Any] | None = None,
) -> dict[str, Any]:
    analysis = colour_analysis or colour_repository.get_colour_analysis_by_photo_id(photo_id)
    if analysis is None:
        raise ValueError(
            "Colour analysis not found for photo; run /analyze/colour first",
        )

    built = build_personal_colour_profile(analysis["derivedMeasurements"])

    if not persist:
        return {
            "id": "ephemeral",
            "photoId": photo_id,
            "colourAnalysisId": analysis.get("id"),
            "version": PROFILE_FEATURE_VERSION,
            "representatives": built["representatives"],
            "relationships": built["relationships"],
            "featureVector": built["featureVector"],
            "featureRegistry": built["featureRegistry"],
            "warnings": built["warnings"],
            "createdAt": "",
        }

    return profile_repository.upsert_personal_colour_profile(
        photo_id=photo_id,
        colour_analysis_id=analysis.get("id"),
        version=PROFILE_FEATURE_VERSION,
        representatives=built["representatives"],
        relationships=built["relationships"],
        feature_vector=built["featureVector"],
        feature_registry=built["featureRegistry"],
        warnings=built["warnings"],
    )


def get_profile(photo_id: str) -> dict[str, Any] | None:
    return profile_repository.get_personal_colour_profile(photo_id)
