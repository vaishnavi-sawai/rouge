"""Pydantic schemas for face analysis API responses."""

from __future__ import annotations

from pydantic import BaseModel, Field


class LandmarkPointModel(BaseModel):
    index: int
    x: float
    y: float
    z: float


class RegionPolygonModel(BaseModel):
    name: str
    polygon: list[tuple[float, float]]


class FaceAnalysisResultModel(BaseModel):
    id: str
    photo_id: str = Field(alias="photoId")
    detection_confidence: float = Field(alias="detectionConfidence")
    landmarks: list[LandmarkPointModel]
    regions: list[RegionPolygonModel]
    warnings: list[str]
    image_width: int = Field(alias="imageWidth")
    image_height: int = Field(alias="imageHeight")
    created_at: str = Field(alias="createdAt")

    model_config = {"populate_by_name": True}
