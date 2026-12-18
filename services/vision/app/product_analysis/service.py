"""Compute product–skin relationships, correlations, and rating models."""

from __future__ import annotations

import math
from typing import Any

import numpy as np

from app.profile.delta_e import (
    delta_c,
    delta_e_2000,
    delta_l,
    hue_difference_degrees,
)
from app.product_analysis.stats import leave_one_out_linear, pearson, spearman

SMALL_N_CAVEAT = (
    "n < 30 — correlation is interesting, not proven. Do not over-interpret."
)

CORRELATION_XS = (
    "h",
    "C",
    "deltaL",
    "deltaC",
    "deltaH",
    "deltaE2000",
    "contrast",
)


def _lab_tuple(item: dict[str, Any] | Any) -> tuple[float, float, float]:
    if isinstance(item, dict):
        return float(item["L"]), float(item["a"]), float(item["b"])
    return float(item.L), float(item.a), float(item.b)


def compute_product_skin(
    skin: dict[str, float] | Any,
    products: list[dict[str, Any]] | list[Any],
) -> list[dict[str, Any]]:
    skin_lab = _lab_tuple(skin)
    deltas: list[dict[str, Any]] = []
    for product in products:
        if isinstance(product, dict):
            shade_id = str(product["shadeId"])
            prod_lab = (
                float(product["L"]),
                float(product["a"]),
                float(product["b"]),
            )
        else:
            shade_id = str(product.shadeId)
            prod_lab = (float(product.L), float(product.a), float(product.b))

        d_l = delta_l(skin_lab, prod_lab)
        d_c = delta_c(skin_lab, prod_lab)
        d_h = hue_difference_degrees(skin_lab, prod_lab)
        d_e = delta_e_2000(skin_lab, prod_lab)
        contrast = abs(d_l)
        deltas.append(
            {
                "shadeId": shade_id,
                "deltaL": d_l,
                "deltaC": d_c,
                "deltaH": d_h,
                "deltaE2000": d_e,
                "contrast": contrast,
            }
        )
    return deltas


def compute_correlations(points: list[dict[str, Any]] | list[Any]) -> dict[str, Any]:
    rows = []
    for p in points:
        if isinstance(p, dict):
            rows.append(p)
        else:
            rows.append(p.model_dump())

    n = len(rows)
    warnings: list[str] = []
    if n < 3:
        warnings.append("Need at least 3 rated products with colours for correlations.")
    if n < 30:
        warnings.append(SMALL_N_CAVEAT)

    y = np.array([float(r["lookRating"]) for r in rows], dtype=np.float64)
    correlations: list[dict[str, Any]] = []
    for x_name in CORRELATION_XS:
        x = np.array([float(r[x_name]) for r in rows], dtype=np.float64)
        correlations.append(
            {
                "x": x_name,
                "y": "lookRating",
                "n": n,
                "pearson": pearson(x, y) if n >= 3 else None,
                "spearman": spearman(x, y) if n >= 3 else None,
                "caveat": SMALL_N_CAVEAT if n < 30 else None,
            }
        )

    return {"n": n, "correlations": correlations, "warnings": warnings}


def fit_rating_models(points: list[dict[str, Any]] | list[Any]) -> dict[str, Any]:
    rows = []
    for p in points:
        if isinstance(p, dict):
            rows.append(p)
        else:
            rows.append(p.model_dump())

    n = len(rows)
    warnings: list[str] = []
    if n < 3:
        warnings.append("Need at least 3 rated products to fit models.")
        return {
            "n": n,
            "models": [
                {
                    "name": "model0",
                    "description": "Predict average lookRating (baseline)",
                    "mae": None,
                    "r2": None,
                    "beatsBaseline": None,
                    "n": n,
                    "coefficients": None,
                }
            ],
            "warnings": warnings,
        }

    if n < 30:
        warnings.append(SMALL_N_CAVEAT)

    y = np.array([float(r["lookRating"]) for r in rows], dtype=np.float64)
    mean_rating = float(np.mean(y))

    # Model 0: always predict mean — LOO mean of training fold
    loo_preds0 = np.zeros(n)
    for i in range(n):
        loo_preds0[i] = float(np.mean(np.delete(y, i)))
    mae0 = float(np.mean(np.abs(y - loo_preds0)))
    ss_res0 = float(np.sum((y - loo_preds0) ** 2))
    ss_tot = float(np.sum((y - mean_rating) ** 2))
    r2_0 = None if ss_tot == 0.0 else 1.0 - ss_res0 / ss_tot

    model0 = {
        "name": "model0",
        "description": "Predict average lookRating (baseline)",
        "mae": mae0,
        "r2": r2_0,
        "beatsBaseline": False,
        "n": n,
        "coefficients": {"intercept": mean_rating},
    }

    # Model 1: ΔL, ΔC, ΔHue, ΔE, contrast
    feature_names_1 = ["deltaL", "deltaC", "deltaH", "deltaE2000", "contrast"]
    X1 = np.column_stack(
        [
            np.ones(n),
            *[np.array([float(r[f]) for r in rows]) for f in feature_names_1],
        ]
    )
    mae1, r2_1, coef1 = leave_one_out_linear(X1, y)
    beats1 = mae1 is not None and mae1 < mae0
    coeffs1 = None
    if coef1 is not None:
        coeffs1 = {"intercept": float(coef1[0])}
        for i, name in enumerate(feature_names_1):
            coeffs1[name] = float(coef1[i + 1])

    model1 = {
        "name": "model1",
        "description": "Linear on deltaL, deltaC, deltaH, deltaE2000, contrast",
        "mae": mae1,
        "r2": r2_1,
        "beatsBaseline": beats1,
        "n": n,
        "coefficients": coeffs1,
    }

    # Model 2: Model 1 + one-hot category + finish
    categories = sorted({str(r["category"]) for r in rows})
    finishes = sorted({str(r["finish"]) for r in rows})
    cat_features = categories[1:]  # drop first for identifiability
    fin_features = finishes[1:]

    blocks = [
        np.ones(n),
        *[np.array([float(r[f]) for r in rows]) for f in feature_names_1],
    ]
    feature_names_2 = list(feature_names_1)
    for c in cat_features:
        blocks.append(np.array([1.0 if str(r["category"]) == c else 0.0 for r in rows]))
        feature_names_2.append(f"category:{c}")
    for f in fin_features:
        blocks.append(np.array([1.0 if str(r["finish"]) == f else 0.0 for r in rows]))
        feature_names_2.append(f"finish:{f}")

    X2 = np.column_stack(blocks)
    # Need more rows than columns for LOO stability
    if n <= X2.shape[1]:
        warnings.append(
            f"Model 2 skipped: n={n} is not greater than feature count {X2.shape[1]}."
        )
        model2 = {
            "name": "model2",
            "description": "Model 1 + category + finish one-hots",
            "mae": None,
            "r2": None,
            "beatsBaseline": None,
            "n": n,
            "coefficients": None,
        }
    else:
        mae2, r2_2, coef2 = leave_one_out_linear(X2, y)
        beats2 = mae2 is not None and mae2 < mae0
        coeffs2 = None
        if coef2 is not None:
            coeffs2 = {"intercept": float(coef2[0])}
            for i, name in enumerate(feature_names_2):
                coeffs2[name] = float(coef2[i + 1])
        model2 = {
            "name": "model2",
            "description": "Model 1 + category + finish one-hots",
            "mae": mae2,
            "r2": r2_2,
            "beatsBaseline": beats2,
            "n": n,
            "coefficients": coeffs2,
        }

    if not beats1 and (model2.get("beatsBaseline") is not True):
        warnings.append(
            "Neither Model 1 nor Model 2 beats Model 0 on LOO MAE — keep the baseline."
        )

    return {
        "n": n,
        "models": [model0, model1, model2],
        "warnings": warnings,
    }


def lab_chroma_hue(L: float, a: float, b: float) -> tuple[float, float]:
    c = math.hypot(a, b)
    h = math.degrees(math.atan2(b, a)) % 360.0
    return c, h
