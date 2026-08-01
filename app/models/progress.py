from typing import Optional

from sqlalchemy import ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class ProgressORM(Base):
    __tablename__ = "progress"
    __table_args__ = (
        UniqueConstraint(
            "member_id", "course_id", "node_id", name="uq_progress_member_course_node"
        ),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    member_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("members.id", ondelete="CASCADE"),
        nullable=False,
    )
    course_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("courses.id", ondelete="CASCADE"),
        nullable=False,
    )
    node_id: Mapped[str] = mapped_column(
        String(128),
        ForeignKey("nodes.id", ondelete="CASCADE"),
        nullable=False,
    )
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="unset"
    )  # unset | learning | done
    mastery: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_studied_at: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)

    member: Mapped["MemberORM"] = relationship(  # noqa: F821
        "MemberORM", back_populates="progress_rows"
    )
    course: Mapped["CourseORM"] = relationship(  # noqa: F821
        "CourseORM", back_populates="progress_rows"
    )
