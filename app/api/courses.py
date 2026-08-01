from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.models.course import CourseORM, NodeORM
from app.models.progress import ProgressORM
from app.schemas.course import (
    CourseCreate,
    CourseDetail,
    CourseSummary,
    CourseUpdate,
    NodeIn,
    NodeOut,
)

router = APIRouter(prefix="/courses", tags=["courses"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _parse_meta(raw: str) -> dict[str, Any]:
    try:
        data = json.loads(raw or "{}")
        return data if isinstance(data, dict) else {}
    except json.JSONDecodeError:
        return {}


def _node_out(n: NodeORM) -> NodeOut:
    try:
        groups = json.loads(n.child_groups_json or "[]")
    except json.JSONDecodeError:
        groups = []
    if not isinstance(groups, list):
        groups = []
    return NodeOut(
        id=n.id,
        parent_id=n.parent_id,
        title=n.title,
        description=n.description or "",
        sort_order=n.sort_order,
        child_groups=groups,
    )


async def _replace_nodes(
    session: AsyncSession, course_id: str, nodes: list[NodeIn], now: str
) -> None:
    # Delete progress for old nodes of this course, then nodes
    await session.execute(delete(ProgressORM).where(ProgressORM.course_id == course_id))
    await session.execute(delete(NodeORM).where(NodeORM.course_id == course_id))
    for n in nodes:
        session.add(
            NodeORM(
                id=n.id,
                course_id=course_id,
                parent_id=n.parent_id,
                title=n.title,
                description=n.description or "",
                sort_order=n.sort_order,
                child_groups_json=json.dumps(
                    [g.model_dump() for g in n.child_groups], ensure_ascii=False
                ),
                created_at=now,
                updated_at=now,
            )
        )


@router.get("", response_model=list[CourseSummary])
async def list_courses(session: AsyncSession = Depends(get_session)):
    count_sq = (
        select(NodeORM.course_id, func.count(NodeORM.id).label("node_count"))
        .group_by(NodeORM.course_id)
        .subquery()
    )
    stmt = (
        select(CourseORM, func.coalesce(count_sq.c.node_count, 0))
        .outerjoin(count_sq, CourseORM.id == count_sq.c.course_id)
        .order_by(CourseORM.title.asc())
    )
    rows = (await session.execute(stmt)).all()
    return [
        CourseSummary(
            id=c.id, title=c.title, subject=c.subject, node_count=int(nc or 0)
        )
        for c, nc in rows
    ]


@router.get("/{course_id}", response_model=CourseDetail)
async def get_course(course_id: str, session: AsyncSession = Depends(get_session)):
    c = await session.get(CourseORM, course_id)
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    nodes = (
        await session.scalars(
            select(NodeORM)
            .where(NodeORM.course_id == course_id)
            .order_by(NodeORM.sort_order.asc(), NodeORM.id.asc())
        )
    ).all()
    return CourseDetail(
        id=c.id,
        title=c.title,
        subject=c.subject,
        source_text=c.source_text,
        meta=_parse_meta(c.meta_json),
        nodes=[_node_out(n) for n in nodes],
        created_at=c.created_at,
        updated_at=c.updated_at,
    )


@router.post("", response_model=CourseDetail, status_code=201)
async def create_course(
    body: CourseCreate, session: AsyncSession = Depends(get_session)
):
    now = _now_iso()
    course_id = body.id or str(uuid.uuid4())
    existing = await session.get(CourseORM, course_id)
    if existing:
        raise HTTPException(status_code=422, detail="Course id already exists")
    c = CourseORM(
        id=course_id,
        title=body.title,
        subject=body.subject,
        source_text=body.source_text,
        meta_json=json.dumps(body.meta or {}, ensure_ascii=False),
        created_at=now,
        updated_at=now,
    )
    session.add(c)
    await _replace_nodes(session, course_id, body.nodes, now)
    await session.commit()
    return await get_course(course_id, session)


@router.put("/{course_id}", response_model=CourseDetail)
async def update_course(
    course_id: str,
    body: CourseUpdate,
    session: AsyncSession = Depends(get_session),
):
    c = await session.get(CourseORM, course_id)
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    now = _now_iso()
    if body.title is not None:
        c.title = body.title
    if body.subject is not None:
        c.subject = body.subject
    if body.source_text is not None:
        c.source_text = body.source_text
    if body.meta is not None:
        c.meta_json = json.dumps(body.meta, ensure_ascii=False)
    c.updated_at = now
    if body.nodes is not None:
        await _replace_nodes(session, course_id, body.nodes, now)
    await session.commit()
    return await get_course(course_id, session)


@router.delete("/{course_id}", status_code=204)
async def delete_course(
    course_id: str, session: AsyncSession = Depends(get_session)
):
    c = await session.get(CourseORM, course_id)
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    await session.delete(c)
    await session.commit()
    return Response(status_code=204)
