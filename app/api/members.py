from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.models.member import MemberORM
from app.schemas.member import MemberCreate, MemberOut, MemberUpdate

router = APIRouter(prefix="/members", tags=["members"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _to_out(m: MemberORM) -> MemberOut:
    return MemberOut(
        id=m.id,
        name=m.name,
        role=m.role,
        avatar=m.avatar,
        created_at=m.created_at,
        updated_at=m.updated_at,
    )


@router.get("", response_model=list[MemberOut])
async def list_members(session: AsyncSession = Depends(get_session)):
    rows = (
        await session.scalars(select(MemberORM).order_by(MemberORM.created_at.asc()))
    ).all()
    return [_to_out(m) for m in rows]


@router.post("", response_model=MemberOut, status_code=201)
async def create_member(
    body: MemberCreate, session: AsyncSession = Depends(get_session)
):
    now = _now_iso()
    m = MemberORM(
        id=str(uuid.uuid4()),
        name=body.name,
        role=body.role,
        avatar=body.avatar,
        created_at=now,
        updated_at=now,
    )
    session.add(m)
    await session.commit()
    await session.refresh(m)
    return _to_out(m)


@router.patch("/{member_id}", response_model=MemberOut)
async def update_member(
    member_id: str,
    body: MemberUpdate,
    session: AsyncSession = Depends(get_session),
):
    m = await session.get(MemberORM, member_id)
    if not m:
        raise HTTPException(status_code=404, detail="Member not found")
    data = body.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(m, k, v)
    m.updated_at = _now_iso()
    await session.commit()
    await session.refresh(m)
    return _to_out(m)


@router.delete("/{member_id}", status_code=204)
async def delete_member(
    member_id: str, session: AsyncSession = Depends(get_session)
):
    m = await session.get(MemberORM, member_id)
    if not m:
        raise HTTPException(status_code=404, detail="Member not found")
    await session.delete(m)
    await session.commit()
    return Response(status_code=204)
