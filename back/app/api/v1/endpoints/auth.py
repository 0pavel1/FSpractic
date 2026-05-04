from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.token import TokenPair
from app.schemas.user import UserCreate, UserResponse
from app.services.auth_service import auth_service

router = APIRouter()


class RefreshTokenRequest(BaseModel):
    """Запрос на обновление токена."""

    refresh_token: str


class LogoutRequest(BaseModel):
    """Запрос на logout с refresh токеном."""

    refresh_token: str


@router.post(
    "/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED
)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)) -> Any:
    """
    Регистрация нового пользователя.
    """
    user = await auth_service.register_user(db, user_in)
    return user


@router.post("/login", response_model=TokenPair)
async def login(
    db: AsyncSession = Depends(get_db), form_data: OAuth2PasswordRequestForm = Depends()
) -> Any:
    """
    Получение пары access + refresh токенов (Login).

    Возвращает:
    - access_token: JWT токен на 30 минут
    - refresh_token: JWT токен на 30 дней (сохраняется в БД)
    - token_type: "bearer"
    """
    user = await auth_service.authenticate_user(
        db,
        email=form_data.username,  # В поле username лежит email
        password=form_data.password,
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Создаём пару токенов
    token_pair = await auth_service.create_token_pair(db, user)
    return token_pair


@router.get("/me", response_model=UserResponse)
async def read_users_me(
    current_user: User = Depends(get_current_user),
) -> Any:
    """
    Получить данные текущего пользователя.
    """
    return current_user


@router.post("/refresh", response_model=TokenPair)
async def refresh_token(
    request: RefreshTokenRequest, db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Обновление access токена по refresh токену.

    Процесс:
    1. Проверяет валидность refresh токена
    2. Проверяет что токен не отозван
    3. Создаёт новую пару токенов (rotation)
    4. Отзывает старый refresh токен

    Возвращает новую пару {access_token, refresh_token}
    """
    token_pair = await auth_service.refresh_access_token(db, request.refresh_token)
    return token_pair


@router.post("/logout")
async def logout(request: LogoutRequest, db: AsyncSession = Depends(get_db)) -> Any:
    """
    Выход из системы с отзывом refresh токена.

    Процесс:
    1. Находит refresh токен в БД
    2. Устанавливает revoked=True
    3. Токен больше не может быть использован

    Примечание: Для полного logout на всех устройствах
    используйте /logout/all (admin only)
    """
    await auth_service.revoke_refresh_token(db, request.refresh_token)

    return {"message": "Successfully logged out"}


@router.post("/logout/all")
async def logout_all(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Выход из системы на всех устройствах.

    Отзывает ВСЕ refresh токены пользователя.
    Требует авторизации (действующий access токен).

    Используйте для:
    - Компрометации аккаунта
    - Смены пароля
    - Принудительного завершения всех сессий
    """
    await auth_service.revoke_all_user_tokens(db, str(current_user.id))

    return {"message": "Successfully logged out from all devices"}
