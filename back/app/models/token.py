import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.session import Base

if TYPE_CHECKING:
    from app.models.user import User


class RefreshToken(Base):
    """
    Модель для хранения refresh токенов.

    Refresh токены:
    - Имеют длительное время жизни (7-30 дней)
    - Хранятся в БД для возможности отзыва
    - Могут быть отозваны (revoked) при logout
    - Вращаются при каждом использовании (rotation)
    - Имеют grace period (30 сек) для обработки concurrent refresh
    """

    __tablename__ = "refresh_tokens"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # Сам токен (JWT строка)
    token: Mapped[str] = mapped_column(Text, unique=True, index=True, nullable=False)

    # Владелец токена
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )

    # Время истечения
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )

    # Флаг отзыва (для logout)
    revoked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Время когда токен был использован для rotation (для grace period)
    rotated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Время создания
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # Связь с пользователем
    user: Mapped["User"] = relationship("User", back_populates="refresh_tokens")

    # Индекс для быстрого поиска по user_id + rotated_at
    __table_args__ = (Index("ix_refresh_tokens_user_rotated", "user_id", "rotated_at"),)
