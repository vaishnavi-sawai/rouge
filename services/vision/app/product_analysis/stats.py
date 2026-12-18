"""Pearson / Spearman correlations and linear regression helpers (numpy only)."""

from __future__ import annotations

import math

import numpy as np


def pearson(x: np.ndarray, y: np.ndarray) -> float | None:
    if x.size < 3 or y.size != x.size:
        return None
    if np.std(x) == 0.0 or np.std(y) == 0.0:
        return None
    r = float(np.corrcoef(x, y)[0, 1])
    return r if math.isfinite(r) else None


def _rankdata(a: np.ndarray) -> np.ndarray:
    """Average ranks for ties (1-based ranks)."""
    order = np.argsort(a, kind="mergesort")
    ranks = np.empty(a.size, dtype=np.float64)
    i = 0
    while i < a.size:
        j = i
        while j + 1 < a.size and a[order[j + 1]] == a[order[i]]:
            j += 1
        # average of 1-based ranks from i+1 .. j+1
        avg = 0.5 * ((i + 1) + (j + 1))
        for k in range(i, j + 1):
            ranks[order[k]] = avg
        i = j + 1
    return ranks


def spearman(x: np.ndarray, y: np.ndarray) -> float | None:
    if x.size < 3 or y.size != x.size:
        return None
    return pearson(_rankdata(x), _rankdata(y))


def leave_one_out_linear(
    X: np.ndarray,
    y: np.ndarray,
) -> tuple[float | None, float | None, np.ndarray | None]:
    """LOO linear regression via least squares.

    Returns (MAE, R² on LOO predictions, coefficients fitted on full data).
    X should include intercept column if desired.
    """
    n, p = X.shape
    if n < p + 1 or n < 3:
        return None, None, None

    preds = np.zeros(n, dtype=np.float64)
    for i in range(n):
        mask = np.ones(n, dtype=bool)
        mask[i] = False
        Xi, yi = X[mask], y[mask]
        try:
            coef, *_ = np.linalg.lstsq(Xi, yi, rcond=None)
            preds[i] = float(coef @ X[i])
        except np.linalg.LinAlgError:
            return None, None, None

    residuals = y - preds
    mae = float(np.mean(np.abs(residuals)))
    ss_res = float(np.sum(residuals**2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = None if ss_tot == 0.0 else 1.0 - ss_res / ss_tot

    try:
        full_coef, *_ = np.linalg.lstsq(X, y, rcond=None)
    except np.linalg.LinAlgError:
        full_coef = None

    return mae, r2, full_coef
