from datetime import datetime

from pydantic import UUID4, BaseModel, EmailStr

from app.core.constants import UserRole


# Базовая схема
class UserBase(BaseModel):
    email: EmailStr
    name: str | None = None


# Для создания (регистрации) - тут нужен пароль
class UserCreate(UserBase):
    password: str


# Для обновления профиля
class UserUpdate(BaseModel):
    name: str | None = None


# Для ответа API (читаем юзера) - тут пароля быть НЕ ДОЛЖНО
class UserResponse(UserBase):
    id: UUID4
    role: UserRole = UserRole.USER
    created_at: datetime
    avatar_url: str | None = None

    class Config:
        from_attributes = True


# Админская схема для управления пользователями
class UserAdminUpdate(BaseModel):
    role: UserRole
