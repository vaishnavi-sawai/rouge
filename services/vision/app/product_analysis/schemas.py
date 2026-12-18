from __future__ import annotations

from pydantic import BaseModel, Field


class LabColour(BaseModel):
    L: float
    a: float
    b: float


class ProductLabItem(BaseModel):
    shadeId: str
    L: float
    a: float
    b: float
    category: str | None = None
    finish: str | None = None
    lookRating: float | None = None
    C: float | None = None
    h: float | None = None


class ProductSkinRequest(BaseModel):
    skin: LabColour
    products: list[ProductLabItem]


class ProductSkinDelta(BaseModel):
    shadeId: str
    deltaL: float
    deltaC: float
    deltaH: float
    deltaE2000: float
    contrast: float


class ProductSkinResponse(BaseModel):
    deltas: list[ProductSkinDelta]
    contrastDefinition: str = "abs(deltaL) — lightness contrast vs skin; deltaE2000 also returned"


class CorrelationPoint(BaseModel):
    shadeId: str
    lookRating: float
    h: float
    C: float
    deltaL: float
    deltaC: float
    deltaH: float
    deltaE2000: float
    contrast: float
    category: str
    finish: str


class CorrelationsRequest(BaseModel):
    points: list[CorrelationPoint]


class CorrelationStatModel(BaseModel):
    x: str
    y: str = "lookRating"
    n: int
    pearson: float | None
    spearman: float | None
    caveat: str | None


class CorrelationsResponse(BaseModel):
    n: int
    correlations: list[CorrelationStatModel]
    warnings: list[str] = Field(default_factory=list)


class PredictRequest(BaseModel):
    points: list[CorrelationPoint]


class ModelSummaryModel(BaseModel):
    name: str
    description: str
    mae: float | None
    r2: float | None
    beatsBaseline: bool | None
    n: int
    coefficients: dict[str, float] | None = None


class PredictResponse(BaseModel):
    n: int
    models: list[ModelSummaryModel]
    warnings: list[str] = Field(default_factory=list)
