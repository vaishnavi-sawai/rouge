"""Product–skin deltas, correlations, and simple rating models."""

from app.product_analysis.service import (
    compute_correlations,
    compute_product_skin,
    fit_rating_models,
)

__all__ = [
    "compute_product_skin",
    "compute_correlations",
    "fit_rating_models",
]
