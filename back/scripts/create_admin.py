import asyncio
import sys
from pathlib import Path

# Добавляем корень проекта в path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select

from app.db.session import AsyncSessionLocal
from app.core.constants import UserRole
from app.core.security import get_password_hash
from app.models.meeting import Meeting  # noqa: F401
from app.models.user import User


async def create_admin_user():
    """Создаёт admin пользователя если он не существует."""

    admin_email = "admin@example.com"
    admin_password = "Admin123!"

    async with AsyncSessionLocal() as session:
        # Проверяем, существует ли уже admin
        stmt = select(User).where(User.email == admin_email)
        result = await session.execute(stmt)
        existing_admin = result.scalar_one_or_none()

        if existing_admin:
            print(f"✅ Admin user already exists: {admin_email}")
            print(f"   Role: {existing_admin.role}")
            return

        # Создаём admin пользователя
        password_hash = get_password_hash(admin_password)

        new_admin = User(
            email=admin_email,
            password_hash=password_hash,
            name="System Administrator",
            role=UserRole.ADMIN,
        )

        session.add(new_admin)
        await session.commit()
        await session.refresh(new_admin)

        print("✅ Admin user created successfully!")
        print(f"   Email: {admin_email}")
        print(f"   Password: {admin_password}")
        print(f"   Role: {UserRole.ADMIN.value}")
        print()
        print("⚠️  IMPORTANT: Change the password after first login!")


if __name__ == "__main__":
    print("🔧 Creating admin user...")
    print()
    asyncio.run(create_admin_user())
