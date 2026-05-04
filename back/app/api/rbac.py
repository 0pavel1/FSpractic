from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, HTTPException, status

from app.api.deps import get_current_user
from app.core.constants import ROLE_PERMISSIONS, Permission, UserRole
from app.models.user import User

# =============================================================================
# Role-based Access Control (RBAC) Dependencies
# =============================================================================


async def get_current_user_optional(
    token: Annotated[str | None, Depends()] = None,
) -> User | None:
    """
    Получает текущего пользователя, если токен предоставлен.
    Возвращает None для анонимных (guest) пользователей.
    Это нужно для endpoints, которые работают и для auth, и для guest.
    """
    # TODO: Реализовать позже с OAuth2 scheme
    return None


def require_role(
    allowed_roles: list[UserRole],
) -> Callable:
    """
    Dependency factory для проверки роли пользователя.

    Usage:
        @router.get("/admin", dependencies=[Depends(require_role([UserRole.ADMIN]))])
        async def admin_endpoint():
            ...
    """

    async def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient role. Required one of: {allowed_roles}. Your role: {current_user.role}",
            )
        return current_user

    return role_checker


def require_permissions(
    required_permissions: list[Permission],
) -> Callable:
    """
    Dependency factory для проверки прав доступа пользователя.

    Usage:
        @router.get("/meetings", dependencies=[Depends(require_permissions([Permission.MEETING_READ_OWN]))])
        async def get_meetings():
            ...
    """

    async def permissions_checker(
        current_user: User = Depends(get_current_user),
    ) -> User:
        user_permissions = ROLE_PERMISSIONS.get(current_user.role, [])

        for permission in required_permissions:
            if permission not in user_permissions:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Insufficient permissions. Required: {permission}. Your role: {current_user.role}",
                )

        return current_user

    return permissions_checker


# =============================================================================
# Pre-configured Dependencies (для удобства)
# =============================================================================


# Role-based dependencies
def RequireAdmin(current_user: User = Depends(require_role([UserRole.ADMIN]))) -> User:
    """Dependency для проверки роли ADMIN."""
    return current_user


def RequireUserOrAdmin(
    current_user: User = Depends(require_role([UserRole.USER, UserRole.ADMIN])),
) -> User:
    """Dependency для проверки роли USER или ADMIN."""
    return current_user


# Permission-based dependencies
def RequireMeetingCreate(
    current_user: User = Depends(require_permissions([Permission.MEETING_CREATE])),
) -> User:
    """Dependency для проверки права создания митинга."""
    return current_user


def RequireMeetingReadOwn(
    current_user: User = Depends(require_permissions([Permission.MEETING_READ_OWN])),
) -> User:
    """Dependency для проверки права чтения своих митингов."""
    return current_user


def RequireMeetingShare(
    current_user: User = Depends(require_permissions([Permission.MEETING_SHARE])),
) -> User:
    """Dependency для проверки права sharing митинга."""
    return current_user


def RequireUserReadAll(
    current_user: User = Depends(require_permissions([Permission.USER_READ_ALL])),
) -> User:
    """Dependency для проверки права чтения всех пользователей."""
    return current_user


def RequireRoleManage(
    current_user: User = Depends(require_permissions([Permission.ROLE_MANAGE])),
) -> User:
    """Dependency для проверки права управления ролями."""
    return current_user
