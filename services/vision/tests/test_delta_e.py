"""Tests for CIEDE2000 and pairwise ΔL / ΔC / ΔH helpers."""

from __future__ import annotations

import math

import pytest

from app.profile.delta_e import (
    delta_c,
    delta_e_2000,
    delta_l,
    hue_difference_degrees,
)


def test_delta_e2000_identical_is_zero() -> None:
    lab = (50.0, 2.6772, -79.7751)
    assert delta_e_2000(lab, lab) == pytest.approx(0.0, abs=1e-9)


def test_delta_e2000_sharma_pair() -> None:
    # Sharma et al. (2005) Table I pair #1 expected ΔE00 ≈ 2.0425
    lab1 = (50.0000, 2.6772, -79.7751)
    lab2 = (50.0000, 0.0000, -82.7485)
    assert delta_e_2000(lab1, lab2) == pytest.approx(2.0425, abs=0.001)


def test_delta_e2000_sharma_pair_2() -> None:
    # Sharma Table I pair #2 expected ≈ 2.8615
    lab1 = (50.0000, 3.1571, -77.2803)
    lab2 = (50.0000, 0.0000, -82.7485)
    assert delta_e_2000(lab1, lab2) == pytest.approx(2.8615, abs=0.001)


def test_delta_l_formula() -> None:
    assert delta_l((40.0, 0.0, 0.0), (55.0, 1.0, 2.0)) == pytest.approx(15.0)


def test_delta_c_formula() -> None:
    # C1 = 5, C2 = 13 → ΔC = 8
    assert delta_c((50.0, 3.0, 4.0), (50.0, 5.0, 12.0)) == pytest.approx(8.0)


def test_hue_difference_shortest_path() -> None:
    # h_a ≈ 0°, h_b ≈ 350° → signed diff ≈ -10°
    a = (50.0, 10.0, 0.0)
    b = (50.0, 9.8481, -1.7365)  # ~ -10°
    d = hue_difference_degrees(a, b)
    assert d == pytest.approx(-10.0, abs=0.2)


def test_hue_difference_wrap() -> None:
    a = (50.0, -1.0, 0.0)  # 180°
    b = (50.0, 1.0, 0.0)  # 0°
    d = hue_difference_degrees(a, b)
    assert abs(d) == pytest.approx(180.0, abs=1e-6) or d == pytest.approx(-180.0, abs=1e-6)
    assert -180.0 < d <= 180.0 or math.isclose(d, -180.0)
