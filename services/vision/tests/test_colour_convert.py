"""Numerical tests for sRGB → XYZ → CIELAB → LCh conversions."""

from __future__ import annotations

import math

import numpy as np
import pytest

from app.colour.convert import (
    D65_WHITEPOINT_XYZ,
    lab_to_lch,
    srgb_to_lab,
    srgb_to_xyz,
    srgb_u8_to_lab_point,
    srgb_u8_to_lch_point,
    srgb_u8_to_xyz_point,
)


# Tolerances: floating-point + common reference-table rounding.
XYZ_TOL = 0.15
LAB_TOL = 0.35
LCH_TOL = 0.35


def test_d65_whitepoint_constants() -> None:
    assert D65_WHITEPOINT_XYZ == (95.047, 100.000, 108.883)


def test_srgb_white_to_xyz_lab() -> None:
    xyz = srgb_u8_to_xyz_point(255, 255, 255)
    lab = srgb_u8_to_lab_point(255, 255, 255)

    assert xyz.x == pytest.approx(95.047, abs=XYZ_TOL)
    assert xyz.y == pytest.approx(100.000, abs=XYZ_TOL)
    assert xyz.z == pytest.approx(108.883, abs=XYZ_TOL)

    assert lab.l == pytest.approx(100.0, abs=LAB_TOL)
    assert lab.a == pytest.approx(0.0, abs=LAB_TOL)
    assert lab.b == pytest.approx(0.0, abs=LAB_TOL)


def test_srgb_red_reference_lab() -> None:
    # Bruce Lindbloom / CIE practice reference for sRGB (255,0,0) under D65.
    lab = srgb_u8_to_lab_point(255, 0, 0)
    assert lab.l == pytest.approx(53.2408, abs=LAB_TOL)
    assert lab.a == pytest.approx(80.0925, abs=LAB_TOL)
    assert lab.b == pytest.approx(67.2032, abs=LAB_TOL)


def test_srgb_green_reference_lab() -> None:
    lab = srgb_u8_to_lab_point(0, 255, 0)
    assert lab.l == pytest.approx(87.7347, abs=LAB_TOL)
    assert lab.a == pytest.approx(-86.1827, abs=LAB_TOL)
    assert lab.b == pytest.approx(83.1793, abs=LAB_TOL)


def test_srgb_blue_reference_lab() -> None:
    lab = srgb_u8_to_lab_point(0, 0, 255)
    assert lab.l == pytest.approx(32.2970, abs=LAB_TOL)
    assert lab.a == pytest.approx(79.1875, abs=LAB_TOL)
    assert lab.b == pytest.approx(-107.8602, abs=LAB_TOL)


def test_lab_to_lch_red() -> None:
    lch = srgb_u8_to_lch_point(255, 0, 0)
    assert lch.l == pytest.approx(53.2408, abs=LCH_TOL)
    expected_c = math.hypot(80.0925, 67.2032)
    assert lch.c == pytest.approx(expected_c, abs=LCH_TOL)
    expected_h = math.degrees(math.atan2(67.2032, 80.0925)) % 360.0
    assert lch.h == pytest.approx(expected_h, abs=LCH_TOL)


def test_vectorized_matches_scalar() -> None:
    rgb = np.array([[12, 34, 56], [200, 10, 90]], dtype=np.float64)
    xyz = srgb_to_xyz(rgb)
    lab = srgb_to_lab(rgb)
    lch = lab_to_lch(lab)

    for i, (r, g, b) in enumerate(rgb):
        p_xyz = srgb_u8_to_xyz_point(int(r), int(g), int(b))
        p_lab = srgb_u8_to_lab_point(int(r), int(g), int(b))
        assert xyz[i, 0] == pytest.approx(p_xyz.x, abs=1e-6)
        assert lab[i, 0] == pytest.approx(p_lab.l, abs=1e-6)
        assert lch[i, 0] == pytest.approx(p_lab.l, abs=1e-6)


def test_black_has_near_zero_lightness() -> None:
    lab = srgb_u8_to_lab_point(0, 0, 0)
    assert lab.l == pytest.approx(0.0, abs=LAB_TOL)
