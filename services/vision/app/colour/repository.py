"""PostgreSQL persistence for versioned colour analysis results."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

import psycopg

from app.colour.extract import COLOUR_ANALYSIS_VERSION


def _database_url() -> str:
    url = os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is not configured")
    return url


def upsert_colour_analysis(
    *,
    photo_id: str,
    face_analysis_id: str | None,
    version: str = COLOUR_ANALYSIS_VERSION,
    assumptions: dict[str, Any],
    raw_measurements: list[dict[str, Any]],
    derived_measurements: list[dict[str, Any]],
    warnings: list[str],
) -> dict[str, Any]:
    analysis_id = f"ca_{uuid4().hex}"
    now = datetime.now(timezone.utc)

    with psycopg.connect(_database_url()) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO "ColourAnalysis" (
                    id,
                    "photoId",
                    "faceAnalysisId",
                    version,
                    assumptions,
                    "rawMeasurements",
                    "derivedMeasurements",
                    warnings,
                    "createdAt",
                    "updatedAt"
                )
                VALUES (
                    %(id)s,
                    %(photo_id)s,
                    %(face_analysis_id)s,
                    %(version)s,
                    %(assumptions)s::jsonb,
                    %(raw)s::jsonb,
                    %(derived)s::jsonb,
                    %(warnings)s::jsonb,
                    %(created_at)s,
                    %(updated_at)s
                )
                ON CONFLICT ("photoId", version) DO UPDATE SET
                    "faceAnalysisId" = EXCLUDED."faceAnalysisId",
                    assumptions = EXCLUDED.assumptions,
                    "rawMeasurements" = EXCLUDED."rawMeasurements",
                    "derivedMeasurements" = EXCLUDED."derivedMeasurements",
                    warnings = EXCLUDED.warnings,
                    "updatedAt" = EXCLUDED."updatedAt"
                RETURNING
                    id,
                    "photoId",
                    "faceAnalysisId",
                    version,
                    assumptions,
                    "rawMeasurements",
                    "derivedMeasurements",
                    warnings,
                    "createdAt"
                """,
                {
                    "id": analysis_id,
                    "photo_id": photo_id,
                    "face_analysis_id": face_analysis_id,
                    "version": version,
                    "assumptions": json.dumps(assumptions),
                    "raw": json.dumps(raw_measurements),
                    "derived": json.dumps(derived_measurements),
                    "warnings": json.dumps(warnings),
                    "created_at": now,
                    "updated_at": now,
                },
            )
            row = cur.fetchone()
            conn.commit()

    if row is None:
        raise RuntimeError("Failed to persist colour analysis")

    return _row_to_dict(row)


def get_colour_analysis_by_photo_id(
    photo_id: str,
    *,
    version: str = COLOUR_ANALYSIS_VERSION,
) -> dict[str, Any] | None:
    with psycopg.connect(_database_url()) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    id,
                    "photoId",
                    "faceAnalysisId",
                    version,
                    assumptions,
                    "rawMeasurements",
                    "derivedMeasurements",
                    warnings,
                    "createdAt"
                FROM "ColourAnalysis"
                WHERE "photoId" = %s AND version = %s
                """,
                (photo_id, version),
            )
            row = cur.fetchone()

    if row is None:
        return None
    return _row_to_dict(row)


def _row_to_dict(row: tuple[Any, ...]) -> dict[str, Any]:
    return {
        "id": row[0],
        "photoId": row[1],
        "faceAnalysisId": row[2],
        "version": row[3],
        "assumptions": row[4],
        "rawMeasurements": row[5],
        "derivedMeasurements": row[6],
        "warnings": row[7],
        "createdAt": row[8].isoformat(),
    }
