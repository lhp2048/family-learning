from typing import Optional

from sqlalchemy import ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class CourseORM(Base):
    __tablename__ = "courses"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(512), nullable=False)
    subject: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    source_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    meta_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)

    nodes: Mapped[list["NodeORM"]] = relationship(
        "NodeORM",
        back_populates="course",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    progress_rows: Mapped[list["ProgressORM"]] = relationship(  # noqa: F821
        "ProgressORM",
        back_populates="course",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class NodeORM(Base):
    __tablename__ = "nodes"
    __table_args__ = (
        Index("ix_nodes_course_id", "course_id"),
        Index("ix_nodes_course_parent", "course_id", "parent_id"),
    )

    id: Mapped[str] = mapped_column(String(128), primary_key=True)
    course_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("courses.id", ondelete="CASCADE"),
        nullable=False,
    )
    parent_id: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    title: Mapped[str] = mapped_column(String(512), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    child_groups_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)

    course: Mapped["CourseORM"] = relationship("CourseORM", back_populates="nodes")
