from enum import Enum

# =============================================================================
# File Upload
# =============================================================================
ALLOWED_EXTENSIONS = {
    "mp3",
    "wav",
    "m4a",
}


# =============================================================================
# RBAC - Roles
# =============================================================================
class UserRole(str, Enum):
    """
    Роли пользователей в системе.

    Guest: Неавторизованный (только register/login)
    User: Авторизованный пользователь (базовые операции)
    Admin: Администратор (полный доступ + управление)
    """

    GUEST = "guest"
    USER = "user"
    ADMIN = "admin"


# =============================================================================
# RBAC - Permissions
# =============================================================================
class Permission(str, Enum):
    """
    Разрешения для контроля доступа к ресурсам.
    """

    # User permissions
    USER_CREATE = "user:create"
    USER_READ_OWN = "user:read:own"
    USER_UPDATE_OWN = "user:update:own"
    USER_DELETE_OWN = "user:delete:own"

    # Admin user permissions
    USER_READ_ALL = "user:read:all"
    USER_UPDATE_ANY = "user:update:any"
    USER_DELETE_ANY = "user:delete:any"

    # Meeting permissions
    MEETING_CREATE = "meeting:create"
    MEETING_READ_OWN = "meeting:read:own"
    MEETING_UPDATE_OWN = "meeting:update:own"
    MEETING_DELETE_OWN = "meeting:delete:own"
    MEETING_SHARE = "meeting:share"  # Создание публичной ссылки

    # Admin meeting permissions
    MEETING_READ_ALL = "meeting:read:all"
    MEETING_UPDATE_ANY = "meeting:update:any"
    MEETING_DELETE_ANY = "meeting:delete:any"

    # Role management
    ROLE_MANAGE = "role:manage"


# =============================================================================
# Role → Permissions Matrix
# =============================================================================
ROLE_PERMISSIONS: dict[UserRole, list[Permission]] = {
    UserRole.GUEST: [],
    UserRole.USER: [
        Permission.USER_READ_OWN,
        Permission.USER_UPDATE_OWN,
        Permission.USER_DELETE_OWN,
        Permission.MEETING_CREATE,
        Permission.MEETING_READ_OWN,
        Permission.MEETING_UPDATE_OWN,
        Permission.MEETING_DELETE_OWN,
        Permission.MEETING_SHARE,
    ],
    UserRole.ADMIN: [
        Permission.USER_CREATE,
        Permission.USER_READ_OWN,
        Permission.USER_UPDATE_OWN,
        Permission.USER_DELETE_OWN,
        Permission.USER_READ_ALL,
        Permission.USER_UPDATE_ANY,
        Permission.USER_DELETE_ANY,
        Permission.MEETING_CREATE,
        Permission.MEETING_READ_OWN,
        Permission.MEETING_UPDATE_OWN,
        Permission.MEETING_DELETE_OWN,
        Permission.MEETING_READ_ALL,
        Permission.MEETING_UPDATE_ANY,
        Permission.MEETING_DELETE_ANY,
        Permission.ROLE_MANAGE,
    ],
}
