from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.models.course import CourseORM, NodeORM
from app.models.member import MemberORM
from app.models.progress import ProgressORM
from app.schemas.progress import ContinueOut, ProgressOut, ProgressUpsert

router = APIRouter(tags=["progress"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _to_out(p: ProgressORM) -> ProgressOut:
    return ProgressOut(
        id=p.id,
        member_id=p.member_id,
        course_id=p.course_id,
        node_id=p.node_id,
        status=p.status,
        mastery=p.mastery,
        last_studied_at=p.last_studied_at,
        updated_at=p.updated_at,
    )


@router.get("/members/{member_id}/progress", response_model=list[ProgressOut])
async def list_progress(
    member_id: str,
    course_id: Optional[str] = Query(default=None),
    session: AsyncSession = Depends(get_session),
):
    member = await session.get(MemberORM, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    stmt = select(ProgressORM).where(ProgressORM.member_id == member_id)
    if course_id:
        stmt = stmt.where(ProgressORM.course_id == course_id)
    rows = (await session.scalars(stmt)).all()
    return [_to_out(p) for p in rows]


@router.put(
    "/members/{member_id}/progress/{node_id}",
    response_model=ProgressOut,
)
async def upsert_progress(
    member_id: str,
    node_id: str,
    body: ProgressUpsert,
    session: AsyncSession = Depends(get_session),
):
    member = await session.get(MemberORM, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    course = await session.get(CourseORM, body.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    node = await session.get(NodeORM, node_id)
    if not node or node.course_id != body.course_id:
        raise HTTPException(status_code=404, detail="Node not found")

    stmt = select(ProgressORM).where(
        ProgressORM.member_id == member_id,
        ProgressORM.course_id == body.course_id,
        ProgressORM.node_id == node_id,
    )
    row = await session.scalar(stmt)
    now = _now_iso()
    studying = False
    if row is None:
        status = body.status if body.status is not None else "unset"
        mastery = body.mastery if body.mastery is not None else 0
        studying = status in ("learning", "done") or (
            body.mastery is not None and body.mastery > 0
        )
        row = ProgressORM(
            id=str(uuid.uuid4()),
            member_id=member_id,
            course_id=body.course_id,
            node_id=node_id,
            status=status,
            mastery=mastery,
            last_studied_at=now if studying else None,
            updated_at=now,
        )
        session.add(row)
    else:
        if body.status is not None:
            row.status = body.status
            if body.status in ("learning", "done"):
                studying = True
        if body.mastery is not None:
            row.mastery = body.mastery
            if body.mastery > 0:
                studying = True
        if studying:
            row.last_studied_at = now
        row.updated_at = now

    await session.commit()
    await session.refresh(row)
    return _to_out(row)


@router.get("/members/{member_id}/continue", response_model=ContinueOut)
async def continue_learning(
    member_id: str, session: AsyncSession = Depends(get_session)
):
    member = await session.get(MemberORM, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    stmt = (
        select(ProgressORM, CourseORM.title, NodeORM.title)
        .join(CourseORM, CourseORM.id == ProgressORM.course_id)
        .join(NodeORM, NodeORM.id == ProgressORM.node_id)
        .where(
            ProgressORM.member_id == member_id,
            ProgressORM.last_studied_at.is_not(None),
        )
        .order_by(ProgressORM.last_studied_at.desc())
        .limit(1)
    )
    result = await session.execute(stmt)
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="No continue target")
    p, course_title, node_title = row
    assert p.last_studied_at is not None
    return ContinueOut(
        member_id=p.member_id,
        course_id=p.course_id,
        node_id=p.node_id,
        status=p.status,
        mastery=p.mastery,
        last_studied_at=p.last_studied_at,
        course_title=course_title,
        node_title=node_title,
    )
