"""sRGB → XYZ → CIELAB → LCh conversions.

Assumptions (Milestone 4)
------------------------
* **RGB encoding:** IEC 61966-2-1 sRGB (gamma-encoded channel values).
* **Input range:** 8-bit integers in ``[0, 255]`` or floats in ``[0, 1]``.
  Values outside those ranges are clipped before conversion.
* **Working colour space after decode:** linear-light sRGB relative to CIE D65.
* **Illuminant / white point:** CIE standard illuminant **D65**,
  2° observer XYZ white point:
  ``Xn, Yn, Zn = 95.047, 100.000, 108.883`` (Yn = 100).
* **RGB → XYZ matrix:** sRGB / D65 matrix from IEC 61966-2-1
  (same coefficients as used by Bruce Lindbloom / CIE practice).
* **XYZ → CIELAB:** CIE 1976 L*a*b* with the standard piecewise f(t)
  (ε = 216/24389, κ = 24389/27).
* **LAB → LCh:** CIE L*C*h° where
  ``C* = sqrt(a*² + b*²)`` and ``h° = atan2(b*, a*)`` in degrees ``[0, 360)``.

This module intentionally contains **no** seasonal / warm-cool classification.
"""

from __future__ import annotations

from dataclasses import dataclass
import math

import numpy as np

# CIE D65, 2° observer, Yn scaled to 100 (IEC 61966-2-1 / common colour-science tables).
D65_WHITEPOINT_XYZ = (95.047, 100.000, 108.883)

# sRGB → XYZ (D65) matrix (IEC 61966-2-1).
_SRGB_TO_XYZ = np.array(
    [
        [0.4124564, 0.3575761, 0.1804375],
        [0.2126729, 0.7151522, 0.0721750],
        [0.0193339, 0.1191920, 0.9503041],
    ],
    dtype=np.float64,
)

# CIE 1976 constants.
_EPSILON = 216.0 / 24389.0  # ≈ 0.008856
_KAPPA = 24389.0 / 27.0  # ≈ 903.3


COLOUR_SCIENCE_META = {
    "rgbEncoding": "sRGB IEC 61966-2-1",
    "rgbRange": "uint8 [0,255] decoded to [0,1] then linearized",
    "colourSpace": "CIELAB (CIE 1976 L*a*b*) and CIE LCh",
    "illuminant": "CIE D65",
    "whitePoint": {
        "Xn": D65_WHITEPOINT_XYZ[0],
        "Yn": D65_WHITEPOINT_XYZ[1],
        "Zn": D65_WHITEPOINT_XYZ[2],
        "observer": "2-degree",
    },
    "conversionMethod": (
        "sRGB companding → linear RGB → XYZ (IEC matrix) → "
        "CIELAB (CIE 1976) → LCh (polar a*b*)"
    ),
    "reference": "IEC 61966-2-1; CIE 15; Bruce Lindbloom reference equations",
}


@dataclass(frozen=True)
class XYZ:
    x: float
    y: float
    z: float


@dataclass(frozen=True)
class LAB:
    l: float
    a: float
    b: float


@dataclass(frozen=True)
class LCh:
    l: float
    c: float
    h: float


def srgb_channel_to_linear(channel: np.ndarray | float) -> np.ndarray | float:
    """Decode a gamma-encoded sRGB channel in [0, 1] to linear light."""
    c = np.asarray(channel, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def normalize_srgb(rgb: np.ndarray) -> np.ndarray:
    """Accept uint8 [0,255] or float [0,1] arrays shaped (..., 3)."""
    arr = np.asarray(rgb, dtype=np.float64)
    if arr.shape[-1] != 3:
        raise ValueError("Expected RGB with last dimension 3")
    if arr.size == 0:
        return arr.reshape(-1, 3)
    max_v = float(np.nanmax(arr)) if arr.size else 0.0
    if max_v > 1.0 + 1e-9:
        arr = arr / 255.0
    return np.clip(arr, 0.0, 1.0)


def srgb_to_xyz(rgb: np.ndarray) -> np.ndarray:
    """Convert sRGB to XYZ. Returns array shaped (..., 3) with Y in [0, 100] scale."""
    encoded = normalize_srgb(rgb)
    linear = srgb_channel_to_linear(encoded)
    flat = linear.reshape(-1, 3)
    xyz = flat @ _SRGB_TO_XYZ.T * 100.0
    return xyz.reshape(encoded.shape)


def _lab_f(t: np.ndarray) -> np.ndarray:
    return np.where(t > _EPSILON, np.cbrt(t), (_KAPPA * t + 16.0) / 116.0)


def xyz_to_lab(xyz: np.ndarray) -> np.ndarray:
    """Convert XYZ (Yn=100 scale) to CIELAB. Returns (..., 3) as L*, a*, b*."""
    arr = np.asarray(xyz, dtype=np.float64)
    xn, yn, zn = D65_WHITEPOINT_XYZ
    x = arr[..., 0] / xn
    y = arr[..., 1] / yn
    z = arr[..., 2] / zn
    fx = _lab_f(x)
    fy = _lab_f(y)
    fz = _lab_f(z)
    l = 116.0 * fy - 16.0
    a = 500.0 * (fx - fy)
    b = 200.0 * (fy - fz)
    return np.stack([l, a, b], axis=-1)


def lab_to_lch(lab: np.ndarray) -> np.ndarray:
    """Convert CIELAB to LCh. Hue in degrees [0, 360)."""
    arr = np.asarray(lab, dtype=np.float64)
    l = arr[..., 0]
    a = arr[..., 1]
    b = arr[..., 2]
    c = np.sqrt(a * a + b * b)
    h = np.degrees(np.arctan2(b, a)) % 360.0
    return np.stack([l, c, h], axis=-1)


def srgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    return xyz_to_lab(srgb_to_xyz(rgb))


def srgb_to_lch(rgb: np.ndarray) -> np.ndarray:
    return lab_to_lch(srgb_to_lab(rgb))


def srgb_u8_to_lab_point(r: int, g: int, b: int) -> LAB:
    lab = srgb_to_lab(np.array([[r, g, b]], dtype=np.float64))[0]
    return LAB(l=float(lab[0]), a=float(lab[1]), b=float(lab[2]))


def srgb_u8_to_xyz_point(r: int, g: int, b: int) -> XYZ:
    xyz = srgb_to_xyz(np.array([[r, g, b]], dtype=np.float64))[0]
    return XYZ(x=float(xyz[0]), y=float(xyz[1]), z=float(xyz[2]))


def srgb_u8_to_lch_point(r: int, g: int, b: int) -> LCh:
    lch = srgb_to_lch(np.array([[r, g, b]], dtype=np.float64))[0]
    return LCh(l=float(lch[0]), c=float(lch[1]), h=float(lch[2]))


def circular_mean_degrees(hues: np.ndarray) -> float:
    """Circular mean of hue angles in degrees."""
    if hues.size == 0:
        return float("nan")
    rad = np.deg2rad(hues.astype(np.float64))
    mean_sin = float(np.mean(np.sin(rad)))
    mean_cos = float(np.mean(np.cos(rad)))
    return float(np.rad2deg(math.atan2(mean_sin, mean_cos)) % 360.0)


def circular_std_degrees(hues: np.ndarray) -> float:
    """Circular standard deviation (degrees) via resultant length."""
    if hues.size == 0:
        return float("nan")
    rad = np.deg2rad(hues.astype(np.float64))
    r = math.hypot(float(np.mean(np.sin(rad))), float(np.mean(np.cos(rad))))
    r = min(max(r, 0.0), 1.0)
    if r < 1e-12:
        return 180.0
    return float(np.rad2deg(math.sqrt(-2.0 * math.log(r))))
