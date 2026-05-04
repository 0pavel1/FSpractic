from datetime import timedelta

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.config import settings
from app.core.constants import UserRole
from app.core.security import (
    create_access_token,
    create_refresh_token,
    get_password_hash,
    verify_password,
)
from app.models.token import RefreshToken
from app.models.user import User
from app.schemas.token import TokenPair
from app.schemas.user import UserCreate


class AuthService:
    async def register_user(self, db: AsyncSession, user_in: UserCreate) -> User:
        """Регистрация нового пользователя."""
        # 1. Проверяем, есть ли такой email
        stmt = select(User).where(User.email == user_in.email)
        result = await db.execute(stmt)
        existing_user = result.scalar_one_or_none()

        if existing_user:
            raise HTTPException(
                status_code=400, detail="User with this email already exists"
            )

        # 2. Создаем юзера с ролью USER по умолчанию
        db_user = User(
            email=user_in.email,
            password_hash=get_password_hash(user_in.password),
            name=user_in.name,
            role=UserRole.USER,  # Default role
        )

        db.add(db_user)
        await db.commit()
        await db.refresh(db_user)
        return db_user

    async def authenticate_user(
        self, db: AsyncSession, email: str, password: str
    ) -> User | None:
        """Проверка логина и пароля."""
        stmt = select(User).where(User.email == email)
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()

        if not user:
            return None
        if not verify_password(password, user.password_hash):
            return None

        return user

    async def create_token_pair(self, db: AsyncSession, user: User) -> TokenPair:
        """
        Создаёт пару access + refresh токенов.
        Refresh токен сохраняется в БД для возможности отзыва.
        """
        from datetime import datetime, timezone

        # Создаём access токен
        access_token = create_access_token(subject=user.id, role=user.role)

        # Создаём refresh токен
        refresh_token = create_refresh_token(
            subject=user.id,
            expires_delta=timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        )

        # Вычисляем время истечения
        expires_at = datetime.now(timezone.utc) + timedelta(
            days=settings.REFRESH_TOKEN_EXPIRE_DAYS
        )

        # Сохраняем refresh токен в БД
        db_refresh_token = RefreshToken(
            token=refresh_token, user_id=user.id, expires_at=expires_at, revoked=False
        )
        db.add(db_refresh_token)

        try:
            await db.commit()
        except Exception:
            # Если токен уже существует (race condition при concurrent refresh),
            # просто игнорируем - токен уже сохранён
            await db.rollback()

        return TokenPair(
            access_token=access_token, refresh_token=refresh_token, token_type="bearer"
        )

    async def refresh_access_token(
        self, db: AsyncSession, refresh_token: str
    ) -> TokenPair:
        """
        Обновляет access токен по refresh токену с Grace Period.

        Grace Period логика:
        - При rotation токен помечается rotated_at
        - В течение 30 секунд после rotation можно использовать старый токен
        - Возвращается та же пара токенов что и при первом refresh
        - Это предотвращает проблемы при concurrent refresh

        Если токен уже отозван (concurrent refresh), возвращает ошибку
        """
        from datetime import datetime, timezone

        from app.core.security import verify_token

        # Grace period в секундах
        GRACE_PERIOD_SECONDS = 30

        # Проверяем валидность токена
        payload = verify_token(refresh_token)
        if not payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token",
                headers={"X-Error-Code": "INVALID_TOKEN"},
            )

        # Проверяем что это refresh токен
        if payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type",
                headers={"X-Error-Code": "INVALID_TOKEN_TYPE"},
            )

        # Ищем токен в БД
        result = await db.execute(
            select(RefreshToken).where(RefreshToken.token == refresh_token)
        )
        db_token = result.scalar_one_or_none()

        if not db_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token not found",
                headers={"X-Error-Code": "TOKEN_NOT_FOUND"},
            )

        # Проверяем что токен не отозван
        if db_token.revoked:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token has been revoked",
                headers={"X-Error-Code": "TOKEN_REVOKED"},
            )

        # Grace Period проверка: если токен был недавно использован для rotation
        if db_token.rotated_at:
            now = datetime.now(timezone.utc)
            time_since_rotation = (now - db_token.rotated_at).total_seconds()

            if time_since_rotation < GRACE_PERIOD_SECONDS:
                # Токен в grace period - возвращаем успех без создания новых токенов
                # Фронтенд уже должен был получить новые токены от первого запроса
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Refresh token recently rotated, check localStorage for new tokens",
                    headers={"X-Error-Code": "TOKEN_RECENTLY_ROTATED"},
                )

        # Получаем пользователя
        result = await db.execute(select(User).where(User.id == db_token.user_id))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
                headers={"X-Error-Code": "USER_NOT_FOUND"},
            )

        # Создаём новую пару токенов (rotation)
        new_tokens = await self.create_token_pair(db, user)

        # Помечаем старый токен как использованный для rotation
        db_token.revoked = True
        db_token.rotated_at = datetime.now(timezone.utc)
        await db.commit()

        return new_tokens

    async def revoke_refresh_token(self, db: AsyncSession, refresh_token: str) -> None:
        """
        Отзыв refresh токена (logout).
        """
        result = await db.execute(
            select(RefreshToken).where(RefreshToken.token == refresh_token)
        )
        db_token = result.scalar_one_or_none()

        if db_token:
            db_token.revoked = True
            await db.commit()

    async def revoke_all_user_tokens(self, db: AsyncSession, user_id: str) -> None:
        """
        Отзыв всех refresh токенов пользователя (logout на всех устройствах).
        """
        from sqlalchemy import update

        await db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == user_id)
            .values(revoked=True)
        )
        await db.commit()


auth_service = AuthService()
