"""PostgreSQL persistence for face analysis results (Prisma-compatible table)."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

import psycopg


def _database_url() -> str:
    url = os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is not configured")
    return url


def upsert_face_analysis(
    *,
    photo_id: str,
    detection_confidence: float,
    landmarks: list[dict[str, Any]],
    regions: list[dict[str, Any]],
    warnings: list[str],
    image_width: int,
    image_height: int,
) -> dict[str, Any]:
    analysis_id = f"fa_{uuid4().hex}"
    now = datetime.now(timezone.utc)

    with psycopg.connect(_database_url()) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO "FaceAnalysis" (
                    id,
                    "photoId",
                    "detectionConfidence",
                    landmarks,
                    regions,
                    warnings,
                    "imageWidth",
                    "imageHeight",
                    "createdAt",
                    "updatedAt"
                )
                VALUES (
                    %(id)s,
                    %(photo_id)s,
                    %(confidence)s,
                    %(landmarks)s::jsonb,
                    %(regions)s::jsonb,
                    %(warnings)s::jsonb,
                    %(width)s,
                    %(height)s,
                    %(created_at)s,
                    %(updated_at)s
                )
                ON CONFLICT ("photoId") DO UPDATE SET
                    "detectionConfidence" = EXCLUDED."detectionConfidence",
                    landmarks = EXCLUDED.landmarks,
                    regions = EXCLUDED.regions,
                    warnings = EXCLUDED.warnings,
                    "imageWidth" = EXCLUDED."imageWidth",
                    "imageHeight" = EXCLUDED."imageHeight",
                    "updatedAt" = EXCLUDED."updatedAt"
                RETURNING
                    id,
                    "photoId",
                    "detectionConfidence",
                    landmarks,
                    regions,
                    warnings,
                    "imageWidth",
                    "imageHeight",
                    "createdAt"
                """,
                {
                    "id": analysis_id,
                    "photo_id": photo_id,
                    "confidence": detection_confidence,
                    "landmarks": json.dumps(landmarks),
                    "regions": json.dumps(regions),
                    "warnings": json.dumps(warnings),
                    "width": image_width,
                    "height": image_height,
                    "created_at": now,
                    "updated_at": now,
                },
            )
            row = cur.fetchone()
            conn.commit()

    if row is None:
        raise RuntimeError("Failed to persist face analysis")

    return {
        "id": row[0],
        "photoId": row[1],
        "detectionConfidence": float(row[2]),
        "landmarks": row[3],
        "regions": row[4],
        "warnings": row[5],
        "imageWidth": int(row[6]),
        "imageHeight": int(row[7]),
        "createdAt": row[8].isoformat(),
    }


def get_face_analysis_by_photo_id(photo_id: str) -> dict[str, Any] | None:
    with psycopg.connect(_database_url()) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    id,
                    "photoId",
                    "detectionConfidence",
                    landmarks,
                    regions,
                    warnings,
                    "imageWidth",
                    "imageHeight",
                    "createdAt"
                FROM "FaceAnalysis"
                WHERE "photoId" = %s
                """,
                (photo_id,),
            )
            row = cur.fetchone()

    if row is None:
        return None

    return {
        "id": row[0],
        "photoId": row[1],
        "detectionConfidence": float(row[2]),
        "landmarks": row[3],
        "regions": row[4],
        "warnings": row[5],
        "imageWidth": int(row[6]),
        "imageHeight": int(row[7]),
        "createdAt": row[8].isoformat(),
    }
