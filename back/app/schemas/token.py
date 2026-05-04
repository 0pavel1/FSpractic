from datetime import datetime

from pydantic import UUID4, BaseModel


class RefreshTokenBase(BaseModel):
    """Базовая схема для refresh токена."""

    pass


class RefreshTokenCreate(RefreshTokenBase):
    """Схема для создания refresh токена."""

    token: str
    user_id: UUID4
    expires_at: datetime


class RefreshTokenResponse(RefreshTokenBase):
    """Схема ответа с refresh токеном."""

    id: UUID4
    token: str
    user_id: UUID4
    expires_at: datetime
    revoked: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TokenPair(BaseModel):
    """Пара access + refresh токенов."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
