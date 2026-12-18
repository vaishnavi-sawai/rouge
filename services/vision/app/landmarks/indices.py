"""Canonical MediaPipe Face Mesh / Face Landmarker landmark indices.

All facial geometry code must import indices from this module instead of
hard-coding numeric landmark IDs elsewhere.
"""

from __future__ import annotations

# --- Named anchor landmarks (subset of the 478-point Face Landmarker set) ---

NOSE_TIP = 1
FOREHEAD_CENTER = 10
CHIN = 152
LEFT_CHEEK_CENTER = 50
RIGHT_CHEEK_CENTER = 280
LEFT_MOUTH_CORNER = 61
RIGHT_MOUTH_CORNER = 291
UPPER_LIP_CENTER = 13
LOWER_LIP_CENTER = 14
LEFT_EYE_OUTER = 33
LEFT_EYE_INNER = 133
RIGHT_EYE_OUTER = 263
RIGHT_EYE_INNER = 362
LEFT_EAR_TOP = 234
RIGHT_EAR_TOP = 454

# Face oval (silhouette) — used when deriving hair / jaw bounds.
FACE_OVAL: tuple[int, ...] = (
    10,
    338,
    297,
    332,
    284,
    251,
    389,
    356,
    454,
    323,
    361,
    288,
    397,
    365,
    379,
    378,
    400,
    377,
    152,
    148,
    176,
    149,
    150,
    136,
    172,
    58,
    132,
    93,
    234,
    127,
    162,
    21,
    54,
    103,
    67,
    109,
)

# Left eye contour (closed loop).
LEFT_EYE: tuple[int, ...] = (
    33,
    7,
    163,
    144,
    145,
    153,
    154,
    155,
    133,
    173,
    157,
    158,
    159,
    160,
    161,
    246,
)

# Right eye contour (closed loop).
RIGHT_EYE: tuple[int, ...] = (
    263,
    249,
    390,
    373,
    374,
    380,
    381,
    382,
    362,
    398,
    384,
    385,
    386,
    387,
    388,
    466,
)

# Upper lip: outer upper rim then reverse along the inner upper rim.
UPPER_LIP: tuple[int, ...] = (
    61,
    185,
    40,
    39,
    37,
    0,
    267,
    269,
    270,
    409,
    291,
    308,
    415,
    310,
    311,
    312,
    13,
    82,
    81,
    80,
    191,
    78,
)

# Lower lip: outer lower rim then reverse along the inner lower rim.
LOWER_LIP: tuple[int, ...] = (
    61,
    146,
    91,
    181,
    84,
    17,
    314,
    405,
    321,
    375,
    291,
    308,
    324,
    318,
    402,
    317,
    14,
    87,
    178,
    88,
    95,
    78,
)

# Left cheek patch (closed).
LEFT_CHEEK: tuple[int, ...] = (
    50,
    101,
    118,
    117,
    116,
    123,
    147,
    213,
    192,
    214,
    212,
    216,
    206,
    203,
    129,
    142,
    100,
    120,
    47,
)

# Right cheek patch (closed).
RIGHT_CHEEK: tuple[int, ...] = (
    280,
    330,
    347,
    346,
    345,
    352,
    376,
    433,
    416,
    434,
    432,
    436,
    426,
    423,
    358,
    371,
    329,
    349,
    277,
)

# Forehead band between hairline (oval top) and brows.
FOREHEAD: tuple[int, ...] = (
    10,
    338,
    297,
    332,
    284,
    251,
    389,
    356,
    454,
    323,
    361,
    288,
    301,
    300,
    293,
    334,
    296,
    336,
    9,
    107,
    66,
    105,
    63,
    70,
    46,
    53,
    52,
    65,
    55,
)

# Jaw / lower-face strip along the mandible.
JAW: tuple[int, ...] = (
    172,
    136,
    150,
    149,
    176,
    148,
    152,
    377,
    400,
    378,
    379,
    365,
    397,
    288,
    361,
    323,
    454,
    234,
    93,
    132,
    58,
)

# Seed landmarks for estimated neck (extended geometrically below the chin).
NECK_SEED: tuple[int, ...] = (
    152,
    148,
    176,
    149,
    150,
    136,
    172,
    377,
    400,
    378,
    379,
    365,
    397,
)

# Seed landmarks for estimated hair (extended geometrically above the forehead).
HAIR_SEED: tuple[int, ...] = (
    10,
    109,
    67,
    103,
    54,
    21,
    162,
    127,
    234,
    454,
    356,
    389,
    251,
    284,
    332,
    297,
    338,
)
