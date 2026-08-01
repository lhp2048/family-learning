from typing import Literal, Optional

from pydantic import BaseModel, Field


class MemberCreate(BaseModel):
    name: str = Field(min_length=1, max_length=256)
    role: Literal["parent", "student"]
    avatar: Optional[str] = None


class MemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=256)
    role: Optional[Literal["parent", "student"]] = None
    avatar: Optional[str] = None


class MemberOut(BaseModel):
    id: str
    name: str
    role: str
    avatar: Optional[str] = None
    created_at: str
    updated_at: str
