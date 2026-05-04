from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.constants import UserRole
from app.db.session import get_db
from app.models.user import User

# Указываем URL, где получать токен (для Swagger UI)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        # Декодируем токен
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        user_id = payload.get("sub")
        if user_id is None:
            raise credentials_exception

        # Извлекаем role из токена (если есть)
        role_value = payload.get("role")
        token_role = UserRole(role_value) if role_value else None
    except jwt.PyJWTError as e:
        raise credentials_exception from e
    except ValueError:
        # Invalid role value in token
        raise credentials_exception from None

    # Ищем юзера в базе
    result = await db.execute(select(User).where(User.id == UUID(user_id)))
    user = result.scalar_one_or_none()

    if user is None:
        raise credentials_exception

    # Проверяем, что role в токене совпадает с role в БД
    if token_role and token_role != user.role:
        # Role mismatch - возможно токен украден или роль изменена
        raise credentials_exception

    return user
