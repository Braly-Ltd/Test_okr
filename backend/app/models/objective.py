from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Objective(Base):
    __tablename__ = "objectives"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    level: Mapped[str] = mapped_column(
        Enum("company", "team", "individual", name="okr_level"), nullable=False
    )
    owner_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )
    team_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("teams.id"), nullable=True
    )
    cycle_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cycles.id"), nullable=False
    )
    parent_objective_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("objectives.id"), nullable=True
    )
    progress: Mapped[float] = mapped_column(Float, default=0.0)
    status: Mapped[str] = mapped_column(
        Enum("draft", "active", "completed", "cancelled", name="objective_status"),
        default="draft",
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    owner = relationship("User", back_populates="objectives")
    team = relationship("Team")
    cycle = relationship("Cycle", back_populates="objectives")
    parent = relationship("Objective", remote_side="Objective.id", backref="children")
    key_results = relationship(
        "KeyResult", back_populates="objective", cascade="all, delete-orphan"
    )
