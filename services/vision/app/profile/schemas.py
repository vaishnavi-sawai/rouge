"""Pydantic schemas for personal colour profiles."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class PersonalColourProfileModel(BaseModel):
    id: str
    photo_id: str = Field(alias="photoId")
    colour_analysis_id: str | None = Field(default=None, alias="colourAnalysisId")
    version: str
    representatives: dict[str, Any]
    relationships: dict[str, Any]
    feature_vector: dict[str, float] = Field(alias="featureVector")
    feature_registry: list[dict[str, Any]] = Field(alias="featureRegistry")
    warnings: list[str]
    created_at: str = Field(alias="createdAt")

    model_config = {"populate_by_name": True}
