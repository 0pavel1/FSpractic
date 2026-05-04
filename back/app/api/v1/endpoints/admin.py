from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.rbac import RequireAdmin
from app.core.constants import UserRole
from app.db.session import get_db
from app.models.user import User
from app.schemas.user import UserAdminUpdate, UserResponse

router = APIRouter()


@router.get("/users", response_model=list[UserResponse])
async def list_all_users(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(RequireAdmin),
) -> Any:
    """
    Получить список всех пользователей (Admin only).
    """
    stmt = select(User).offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(RequireAdmin),
) -> Any:
    """
    Получить данные конкретного пользователя (Admin only).
    """
    user = await db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return user


@router.patch("/users/{user_id}/role", response_model=UserResponse)
async def update_user_role(
    user_id: UUID,
    role_data: UserAdminUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(RequireAdmin),
) -> Any:
    """
    Изменить роль пользователя (Admin only).
    """
    user = await db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Защита: нельзя изменить роль последнего админа
    if user.role == UserRole.ADMIN and role_data.role != UserRole.ADMIN:
        # Проверяем, сколько всего админов
        stmt = select(User).where(User.role == UserRole.ADMIN)
        result = await db.execute(stmt)
        admins = result.scalars().all()

        if len(admins) == 1 and admins[0].id == user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot remove the last admin user",
            )

    user.role = role_data.role
    await db.commit()
    await db.refresh(user)

    return user


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(RequireAdmin),
) -> None:
    """
    Удалить пользователя (Admin only).
    """
    user = await db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Защита: нельзя удалить последнего админа
    if user.role == UserRole.ADMIN:
        stmt = select(User).where(User.role == UserRole.ADMIN)
        result = await db.execute(stmt)
        admins = result.scalars().all()

        if len(admins) == 1 and admins[0].id == user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete the last admin user",
            )

    # Защита: нельзя удалить самого себя
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete yourself",
        )

    await db.delete(user)
    await db.commit()
