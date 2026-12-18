"""PostgreSQL persistence for PersonalColourProfile."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

import psycopg

from app.profile.registry import PROFILE_FEATURE_VERSION


def _database_url() -> str:
    url = os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is not configured")
    return url


def upsert_personal_colour_profile(
    *,
    photo_id: str,
    colour_analysis_id: str | None,
    version: str = PROFILE_FEATURE_VERSION,
    representatives: dict[str, Any],
    relationships: dict[str, Any],
    feature_vector: dict[str, float],
    feature_registry: list[dict[str, Any]],
    warnings: list[str],
) -> dict[str, Any]:
    profile_id = f"pcp_{uuid4().hex}"
    now = datetime.now(timezone.utc)

    with psycopg.connect(_database_url()) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO "PersonalColourProfile" (
                    id,
                    "photoId",
                    "colourAnalysisId",
                    version,
                    representatives,
                    relationships,
                    "featureVector",
                    "featureRegistry",
                    warnings,
                    "createdAt",
                    "updatedAt"
                )
                VALUES (
                    %(id)s,
                    %(photo_id)s,
                    %(colour_analysis_id)s,
                    %(version)s,
                    %(representatives)s::jsonb,
                    %(relationships)s::jsonb,
                    %(feature_vector)s::jsonb,
                    %(feature_registry)s::jsonb,
                    %(warnings)s::jsonb,
                    %(created_at)s,
                    %(updated_at)s
                )
                ON CONFLICT ("photoId", version) DO UPDATE SET
                    "colourAnalysisId" = EXCLUDED."colourAnalysisId",
                    representatives = EXCLUDED.representatives,
                    relationships = EXCLUDED.relationships,
                    "featureVector" = EXCLUDED."featureVector",
                    "featureRegistry" = EXCLUDED."featureRegistry",
                    warnings = EXCLUDED.warnings,
                    "updatedAt" = EXCLUDED."updatedAt"
                RETURNING
                    id,
                    "photoId",
                    "colourAnalysisId",
                    version,
                    representatives,
                    relationships,
                    "featureVector",
                    "featureRegistry",
                    warnings,
                    "createdAt"
                """,
                {
                    "id": profile_id,
                    "photo_id": photo_id,
                    "colour_analysis_id": colour_analysis_id,
                    "version": version,
                    "representatives": json.dumps(representatives),
                    "relationships": json.dumps(relationships),
                    "feature_vector": json.dumps(feature_vector),
                    "feature_registry": json.dumps(feature_registry),
                    "warnings": json.dumps(warnings),
                    "created_at": now,
                    "updated_at": now,
                },
            )
            row = cur.fetchone()
            conn.commit()

    if row is None:
        raise RuntimeError("Failed to persist personal colour profile")
    return _row_to_dict(row)


def get_personal_colour_profile(
    photo_id: str,
    *,
    version: str = PROFILE_FEATURE_VERSION,
) -> dict[str, Any] | None:
    with psycopg.connect(_database_url()) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    id,
                    "photoId",
                    "colourAnalysisId",
                    version,
                    representatives,
                    relationships,
                    "featureVector",
                    "featureRegistry",
                    warnings,
                    "createdAt"
                FROM "PersonalColourProfile"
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
        "colourAnalysisId": row[2],
        "version": row[3],
        "representatives": row[4],
        "relationships": row[5],
        "featureVector": row[6],
        "featureRegistry": row[7],
        "warnings": row[8],
        "createdAt": row[9].isoformat(),
    }
