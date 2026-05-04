import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import DateTime, ForeignKey, Index, String, Text
from sqlalchemy import Enum as SqEnum
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.session import Base

if TYPE_CHECKING:
    from app.models.user import User


class MeetingStatus(str, enum.Enum):
    PENDING = "PENDING"  # Загружено, ждет очереди
    PROCESSING = "PROCESSING"  # AI анализирует
    COMPLETED = "COMPLETED"  # Готово
    FAILED = "FAILED"  # Ошибка


class Meeting(Base):
    __tablename__ = "meetings"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String, nullable=False)
    # Краткое описание выносим отдельно для списков, чтобы не тянуть весь JSON
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Путь к файлу в S3
    audio_url: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[MeetingStatus] = mapped_column(
        SqEnum(MeetingStatus), default=MeetingStatus.PENDING, nullable=False
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Флаг публичного доступа (для sharing)
    is_public: Mapped[bool] = mapped_column(default=False, nullable=False)
    # Вся структура (participants, transcript, topics, decisions)
    payload: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    __table_args__ = (Index("ix_meetings_user_created_at", "user_id", "created_at"),)
    user: Mapped["User"] = relationship("User", back_populates="meetings")
