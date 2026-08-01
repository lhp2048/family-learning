from typing import Any, Optional

from pydantic import BaseModel, Field


class ChildGroup(BaseModel):
    relation: str
    childIds: list[str] = Field(default_factory=list)


class NodeIn(BaseModel):
    id: str
    parent_id: Optional[str] = None
    title: str
    description: str = ""
    sort_order: int = 0
    child_groups: list[ChildGroup] = Field(default_factory=list)
    resources: Optional[list[Any]] = None


class NodeOut(BaseModel):
    id: str
    parent_id: Optional[str] = None
    title: str
    description: str = ""
    sort_order: int = 0
    child_groups: list[dict[str, Any]] = Field(default_factory=list)


class CourseSummary(BaseModel):
    id: str
    title: str
    subject: Optional[str] = None
    node_count: int = 0


class CourseDetail(BaseModel):
    id: str
    title: str
    subject: Optional[str] = None
    source_text: Optional[str] = None
    meta: dict[str, Any] = Field(default_factory=dict)
    nodes: list[NodeOut] = Field(default_factory=list)
    created_at: str
    updated_at: str


class CourseCreate(BaseModel):
    id: Optional[str] = None
    title: str = Field(min_length=1)
    subject: Optional[str] = None
    source_text: Optional[str] = None
    meta: Optional[dict[str, Any]] = None
    nodes: list[NodeIn] = Field(default_factory=list)


class CourseUpdate(BaseModel):
    title: Optional[str] = None
    subject: Optional[str] = None
    source_text: Optional[str] = None
    meta: Optional[dict[str, Any]] = None
    nodes: Optional[list[NodeIn]] = None
