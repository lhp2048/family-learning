from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func, select

from app.config import SEED_COURSES_PATH
from app.db import session_factory
from app.models.course import CourseORM, NodeORM
from app.models.member import MemberORM


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _load_seed_payload() -> dict[str, Any]:
    if not SEED_COURSES_PATH.is_file():
        raise FileNotFoundError(f"Seed file missing: {SEED_COURSES_PATH}")
    return json.loads(SEED_COURSES_PATH.read_text(encoding="utf-8"))


async def seed_if_empty() -> None:
    factory = session_factory()
    async with factory() as session:
        course_count = await session.scalar(select(func.count()).select_from(CourseORM))
        member_count = await session.scalar(select(func.count()).select_from(MemberORM))
        now = _now_iso()

        if not course_count:
            payload = _load_seed_payload()
            for course in payload.get("courses") or []:
                meta = course.get("meta") or {}
                # fold per-node resources into meta under nodes_resources if present
                nodes_data = course.get("nodes") or []
                resources_map: dict[str, Any] = {}
                for n in nodes_data:
                    if n.get("resources"):
                        resources_map[n["id"]] = n["resources"]
                if resources_map:
                    meta = {**meta, "resources": resources_map}

                session.add(
                    CourseORM(
                        id=course["id"],
                        title=course.get("title") or course["id"],
                        subject=course.get("subject"),
                        source_text=course.get("source_text"),
                        meta_json=json.dumps(meta, ensure_ascii=False),
                        created_at=now,
                        updated_at=now,
                    )
                )
                for n in nodes_data:
                    session.add(
                        NodeORM(
                            id=n["id"],
                            course_id=course["id"],
                            parent_id=n.get("parent_id"),
                            title=n.get("title") or "",
                            description=n.get("description") or "",
                            sort_order=int(n.get("sort_order") or 0),
                            child_groups_json=json.dumps(
                                n.get("child_groups") or [], ensure_ascii=False
                            ),
                            created_at=now,
                            updated_at=now,
                        )
                    )

        if not member_count:
            defaults = [
                ("家长", "parent"),
                ("学生", "student"),
            ]
            for name, role in defaults:
                session.add(
                    MemberORM(
                        id=str(uuid.uuid4()),
                        name=name,
                        role=role,
                        avatar=None,
                        created_at=now,
                        updated_at=now,
                    )
                )

        await session.commit()
