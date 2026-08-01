from typing import Literal, Optional

from pydantic import BaseModel, Field


class ProgressUpsert(BaseModel):
    course_id: str
    status: Optional[Literal["unset", "learning", "done"]] = None
    mastery: Optional[int] = Field(default=None, ge=0, le=100)


class ProgressOut(BaseModel):
    id: str
    member_id: str
    course_id: str
    node_id: str
    status: str
    mastery: int
    last_studied_at: Optional[str] = None
    updated_at: str


class ContinueOut(BaseModel):
    member_id: str
    course_id: str
    node_id: str
    status: str
    mastery: int
    last_studied_at: str
    course_title: Optional[str] = None
    node_title: Optional[str] = None
