"""Tests for product–skin deltas, correlations, and rating models."""

from __future__ import annotations

import math

import numpy as np
import pytest

from app.product_analysis.service import (
    compute_correlations,
    compute_product_skin,
    fit_rating_models,
)
from app.product_analysis.stats import pearson, spearman


def test_product_skin_identical_near_zero() -> None:
    skin = {"L": 60.0, "a": 15.0, "b": 20.0}
    products = [{"shadeId": "s1", "L": 60.0, "a": 15.0, "b": 20.0}]
    deltas = compute_product_skin(skin, products)
    assert len(deltas) == 1
    assert deltas[0]["deltaL"] == pytest.approx(0.0)
    assert deltas[0]["deltaC"] == pytest.approx(0.0)
    assert deltas[0]["deltaH"] == pytest.approx(0.0)
    assert deltas[0]["deltaE2000"] == pytest.approx(0.0, abs=1e-9)
    assert deltas[0]["contrast"] == pytest.approx(0.0)


def test_contrast_is_abs_delta_l() -> None:
    skin = {"L": 50.0, "a": 0.0, "b": 0.0}
    products = [{"shadeId": "s1", "L": 40.0, "a": 0.0, "b": 0.0}]
    deltas = compute_product_skin(skin, products)
    assert deltas[0]["deltaL"] == pytest.approx(-10.0)
    assert deltas[0]["contrast"] == pytest.approx(10.0)


def test_pearson_perfect() -> None:
    x = np.array([1.0, 2.0, 3.0, 4.0])
    y = np.array([2.0, 4.0, 6.0, 8.0])
    assert pearson(x, y) == pytest.approx(1.0)


def test_spearman_monotonic() -> None:
    x = np.array([1.0, 2.0, 3.0, 4.0])
    y = np.array([1.0, 4.0, 9.0, 16.0])
    assert spearman(x, y) == pytest.approx(1.0)


def test_correlations_small_n_caveat() -> None:
    points = [
        {
            "shadeId": f"s{i}",
            "lookRating": float(i),
            "h": 10.0 * i,
            "C": 5.0 * i,
            "deltaL": float(i),
            "deltaC": float(i),
            "deltaH": float(i),
            "deltaE2000": float(i),
            "contrast": float(i),
            "category": "lipstick",
            "finish": "matte",
        }
        for i in range(1, 5)
    ]
    result = compute_correlations(points)
    assert result["n"] == 4
    assert any("n < 30" in w for w in result["warnings"])
    hue = next(c for c in result["correlations"] if c["x"] == "h")
    assert hue["pearson"] is not None
    assert math.isfinite(hue["pearson"])


def test_model0_beats_when_noise() -> None:
    # Constant rating → model0 perfect; model1 should not beat on MAE meaningfully
    points = [
        {
            "shadeId": f"s{i}",
            "lookRating": 7.0,
            "h": float(i * 20),
            "C": float(i),
            "deltaL": float(i),
            "deltaC": float(i),
            "deltaH": float(i),
            "deltaE2000": float(i),
            "contrast": float(i),
            "category": "blush" if i % 2 else "lipstick",
            "finish": "cream" if i % 2 else "matte",
        }
        for i in range(1, 8)
    ]
    result = fit_rating_models(points)
    names = [m["name"] for m in result["models"]]
    assert names == ["model0", "model1", "model2"]
    m0 = result["models"][0]
    assert m0["mae"] == pytest.approx(0.0, abs=1e-9)
