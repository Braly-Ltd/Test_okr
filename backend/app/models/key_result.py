from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class KeyResult(Base):
    __tablename__ = "key_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    objective_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("objectives.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    unit: Mapped[str] = mapped_column(String(50), default="%")
    start_value: Mapped[float] = mapped_column(Float, default=0.0)
    target_value: Mapped[float] = mapped_column(Float, nullable=False)
    current_value: Mapped[float] = mapped_column(Float, default=0.0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    objective = relationship("Objective", back_populates="key_results")
    check_ins = relationship(
        "CheckIn", back_populates="key_result", cascade="all, delete-orphan"
    )

    @property
    def progress(self) -> float:
        if self.target_value == self.start_value:
            return 1.0 if self.current_value >= self.target_value else 0.0
        return min(
            (self.current_value - self.start_value)
            / (self.target_value - self.start_value),
            1.0,
        )
