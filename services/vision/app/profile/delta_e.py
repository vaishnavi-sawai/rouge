"""CIEDE2000 (ΔE₀₀) colour difference.

Implements the CIE DE2000 formula (Sharma, Wu & Dalal, 2005 / CIE 15)
on CIELAB pairs. No perceptual interpretation beyond the scalar distance.
"""

from __future__ import annotations

import math


def delta_e_2000(
    lab1: tuple[float, float, float] | list[float],
    lab2: tuple[float, float, float] | list[float],
    *,
    k_l: float = 1.0,
    k_c: float = 1.0,
    k_h: float = 1.0,
) -> float:
    """Return CIEDE2000 between two CIELAB colours (L*, a*, b*)."""
    l1, a1, b1 = float(lab1[0]), float(lab1[1]), float(lab1[2])
    l2, a2, b2 = float(lab2[0]), float(lab2[1]), float(lab2[2])

    c1 = math.hypot(a1, b1)
    c2 = math.hypot(a2, b2)
    c_bar = (c1 + c2) / 2.0

    c_bar7 = c_bar**7
    g = 0.5 * (1.0 - math.sqrt(c_bar7 / (c_bar7 + 25.0**7)))

    a1p = (1.0 + g) * a1
    a2p = (1.0 + g) * a2
    c1p = math.hypot(a1p, b1)
    c2p = math.hypot(a2p, b2)

    h1p = 0.0 if (a1p == 0.0 and b1 == 0.0) else math.degrees(math.atan2(b1, a1p)) % 360.0
    h2p = 0.0 if (a2p == 0.0 and b2 == 0.0) else math.degrees(math.atan2(b2, a2p)) % 360.0

    d_lp = l2 - l1
    d_cp = c2p - c1p

    if c1p * c2p == 0.0:
        d_hp = 0.0
    else:
        d_h = h2p - h1p
        if d_h > 180.0:
            d_h -= 360.0
        elif d_h < -180.0:
            d_h += 360.0
        d_hp = 2.0 * math.sqrt(c1p * c2p) * math.sin(math.radians(d_h) / 2.0)

    l_bar_p = (l1 + l2) / 2.0
    c_bar_p = (c1p + c2p) / 2.0

    if c1p * c2p == 0.0:
        h_bar_p = h1p + h2p
    else:
        d_h_sum = abs(h1p - h2p)
        if d_h_sum <= 180.0:
            h_bar_p = (h1p + h2p) / 2.0
        elif (h1p + h2p) < 360.0:
            h_bar_p = (h1p + h2p + 360.0) / 2.0
        else:
            h_bar_p = (h1p + h2p - 360.0) / 2.0

    t = (
        1.0
        - 0.17 * math.cos(math.radians(h_bar_p - 30.0))
        + 0.24 * math.cos(math.radians(2.0 * h_bar_p))
        + 0.32 * math.cos(math.radians(3.0 * h_bar_p + 6.0))
        - 0.20 * math.cos(math.radians(4.0 * h_bar_p - 63.0))
    )

    d_ro = 30.0 * math.exp(-(((h_bar_p - 275.0) / 25.0) ** 2))
    c_bar_p7 = c_bar_p**7
    r_c = 2.0 * math.sqrt(c_bar_p7 / (c_bar_p7 + 25.0**7))
    s_l = 1.0 + (0.015 * (l_bar_p - 50.0) ** 2) / math.sqrt(20.0 + (l_bar_p - 50.0) ** 2)
    s_c = 1.0 + 0.045 * c_bar_p
    s_h = 1.0 + 0.015 * c_bar_p * t
    r_t = -math.sin(math.radians(2.0 * d_ro)) * r_c

    return math.sqrt(
        (d_lp / (k_l * s_l)) ** 2
        + (d_cp / (k_c * s_c)) ** 2
        + (d_hp / (k_h * s_h)) ** 2
        + r_t * (d_cp / (k_c * s_c)) * (d_hp / (k_h * s_h))
    )


def delta_l(lab_a: tuple[float, float, float], lab_b: tuple[float, float, float]) -> float:
    """ΔL* = L*_b − L*_a."""
    return float(lab_b[0] - lab_a[0])


def delta_c(lab_a: tuple[float, float, float], lab_b: tuple[float, float, float]) -> float:
    """ΔC* = C*_b − C*_a where C* = sqrt(a*² + b*²)."""
    c_a = math.hypot(lab_a[1], lab_a[2])
    c_b = math.hypot(lab_b[1], lab_b[2])
    return float(c_b - c_a)


def hue_difference_degrees(
    lab_a: tuple[float, float, float],
    lab_b: tuple[float, float, float],
) -> float:
    """Signed shortest hue difference h_b − h_a in (−180, 180] degrees."""
    h_a = math.degrees(math.atan2(lab_a[2], lab_a[1])) % 360.0
    h_b = math.degrees(math.atan2(lab_b[2], lab_b[1])) % 360.0
    d = h_b - h_a
    if d > 180.0:
        d -= 360.0
    elif d <= -180.0:
        d += 360.0
    return float(d)
