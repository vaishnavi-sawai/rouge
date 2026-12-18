from __future__ import annotations

import os
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

from app.face import service as face_service
from app.face.schemas import FaceAnalysisResultModel
from app.colour import service as colour_service
from app.colour.schemas import ColourAnalysisResultModel
from app.profile import service as profile_service
from app.profile.schemas import PersonalColourProfileModel
from app.product_analysis import service as product_analysis_service
from app.product_analysis.schemas import (
    CorrelationsRequest,
    CorrelationsResponse,
    PredictRequest,
    PredictResponse,
    ProductSkinRequest,
    ProductSkinResponse,
)

app = FastAPI(title="Rouge Vision", version="0.7.0")


class HealthResponse(BaseModel):
    status: str
    service: str


class AnalyzeStoredImageRequest(BaseModel):
    photo_id: str = Field(alias="photoId")
    image_path: str | None = Field(default=None, alias="imagePath")
    storage_key: str | None = Field(default=None, alias="storageKey")

    model_config = {"populate_by_name": True}


def _resolve_storage_path(storage_key: str) -> Path:
    root = Path(os.getenv("STORAGE_LOCAL_ROOT", ".data/uploads")).resolve()
    candidate = (root / storage_key).resolve()
    if not str(candidate).startswith(str(root)):
        raise HTTPException(status_code=400, detail="Invalid storage key")
    if not candidate.is_file():
        raise HTTPException(status_code=404, detail="Stored image not found")
    return candidate


def _to_response(payload: dict) -> FaceAnalysisResultModel:
    return FaceAnalysisResultModel.model_validate(payload)


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="vision")


@app.post("/analyze/face", response_model=FaceAnalysisResultModel)
async def analyze_face(
    photoId: str = Form(...),
    storageKey: str | None = Form(default=None),
    file: UploadFile | None = File(default=None),
) -> FaceAnalysisResultModel:
    """Analyze a stored image uploaded as bytes (preferred) or via storage key."""
    resolved_photo_id = photoId

    try:
        if file is not None:
            image_bytes = await file.read()
            if not image_bytes:
                raise HTTPException(status_code=400, detail="Empty image upload")
            payload = face_service.analyze_face_image(
                photo_id=resolved_photo_id,
                image_source=image_bytes,
            )
        elif storageKey:
            path = _resolve_storage_path(storageKey)
            payload = face_service.analyze_face_image(
                photo_id=resolved_photo_id,
                image_source=path,
            )
        else:
            raise HTTPException(
                status_code=400,
                detail="Provide multipart file or storageKey for a stored image",
            )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Face analysis failed: {exc}") from exc

    return _to_response(payload)


@app.post("/analyze/face/json", response_model=FaceAnalysisResultModel)
def analyze_face_json(body: AnalyzeStoredImageRequest) -> FaceAnalysisResultModel:
    """Analyze an image already on the shared local filesystem."""
    try:
        if body.image_path:
            path = Path(body.image_path)
            if not path.is_file():
                raise HTTPException(status_code=404, detail="imagePath not found")
        elif body.storage_key:
            path = _resolve_storage_path(body.storage_key)
        else:
            raise HTTPException(
                status_code=400,
                detail="Provide imagePath or storageKey",
            )

        payload = face_service.analyze_face_image(
            photo_id=body.photo_id,
            image_source=path,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Face analysis failed: {exc}") from exc

    return _to_response(payload)


@app.get("/analyses/{photo_id}", response_model=FaceAnalysisResultModel)
def get_analysis(photo_id: str) -> FaceAnalysisResultModel:
    payload = face_service.get_analysis(photo_id)
    if payload is None:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return _to_response(payload)


def _to_colour_response(payload: dict) -> ColourAnalysisResultModel:
    return ColourAnalysisResultModel.model_validate(payload)


@app.post("/analyze/colour", response_model=ColourAnalysisResultModel)
async def analyze_colour(
    photoId: str = Form(...),
    storageKey: str | None = Form(default=None),
    file: UploadFile | None = File(default=None),
) -> ColourAnalysisResultModel:
    """Extract quantitative colours for each detected facial region."""
    try:
        if file is not None:
            image_bytes = await file.read()
            if not image_bytes:
                raise HTTPException(status_code=400, detail="Empty image upload")
            payload = colour_service.analyze_colours(
                photo_id=photoId,
                image_source=image_bytes,
            )
        elif storageKey:
            path = _resolve_storage_path(storageKey)
            payload = colour_service.analyze_colours(
                photo_id=photoId,
                image_source=path,
            )
        else:
            raise HTTPException(
                status_code=400,
                detail="Provide multipart file or storageKey for a stored image",
            )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(
            status_code=500,
            detail=f"Colour analysis failed: {exc}",
        ) from exc

    return _to_colour_response(payload)


@app.get("/colours/{photo_id}", response_model=ColourAnalysisResultModel)
def get_colours(photo_id: str) -> ColourAnalysisResultModel:
    payload = colour_service.get_colour_analysis(photo_id)
    if payload is None:
        raise HTTPException(status_code=404, detail="Colour analysis not found")
    return _to_colour_response(payload)


def _to_profile_response(payload: dict) -> PersonalColourProfileModel:
    return PersonalColourProfileModel.model_validate(payload)


@app.post("/analyze/profile", response_model=PersonalColourProfileModel)
def analyze_profile(photoId: str = Form(...)) -> PersonalColourProfileModel:
    """Build and store a PersonalColourProfile from existing colour analysis."""
    try:
        payload = profile_service.build_and_store_profile(photo_id=photoId)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(
            status_code=500,
            detail=f"Profile build failed: {exc}",
        ) from exc
    return _to_profile_response(payload)


@app.get("/profiles/{photo_id}", response_model=PersonalColourProfileModel)
def get_profile(photo_id: str) -> PersonalColourProfileModel:
    payload = profile_service.get_profile(photo_id)
    if payload is None:
        raise HTTPException(status_code=404, detail="Personal colour profile not found")
    return _to_profile_response(payload)


@app.get("/feature-registry")
def get_feature_registry() -> dict:
    from app.profile.registry import PROFILE_FEATURE_VERSION, registry_as_dicts

    return {
        "version": PROFILE_FEATURE_VERSION,
        "features": registry_as_dicts(),
    }


@app.post("/analyze/product-skin", response_model=ProductSkinResponse)
def analyze_product_skin(body: ProductSkinRequest) -> ProductSkinResponse:
    deltas = product_analysis_service.compute_product_skin(
        skin=body.skin,
        products=body.products,
    )
    return ProductSkinResponse(deltas=deltas)


@app.post("/analyze/correlations", response_model=CorrelationsResponse)
def analyze_correlations(body: CorrelationsRequest) -> CorrelationsResponse:
    payload = product_analysis_service.compute_correlations(body.points)
    return CorrelationsResponse.model_validate(payload)


@app.post("/analyze/predict", response_model=PredictResponse)
def analyze_predict(body: PredictRequest) -> PredictResponse:
    payload = product_analysis_service.fit_rating_models(body.points)
    return PredictResponse.model_validate(payload)
