"""Pydantic schemas for colour analysis responses."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class ColourAnalysisResultModel(BaseModel):
    id: str
    photo_id: str = Field(alias="photoId")
    face_analysis_id: str | None = Field(default=None, alias="faceAnalysisId")
    version: str
    assumptions: dict[str, Any]
    raw_measurements: list[dict[str, Any]] = Field(alias="rawMeasurements")
    derived_measurements: list[dict[str, Any]] = Field(alias="derivedMeasurements")
    warnings: list[str]
    created_at: str = Field(alias="createdAt")

    model_config = {"populate_by_name": True}
