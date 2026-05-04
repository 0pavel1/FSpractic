import asyncio
import os
import random
import sys
import uuid
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

# Добавляем путь к приложению
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import settings
from app.models.meeting import Meeting, MeetingStatus
from app.models.user import User


async def generate_mock_meetings():
    engine = create_async_engine(str(settings.SQLALCHEMY_DATABASE_URI))
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        # Получаем первого попавшегося пользователя
        result = await session.execute(select(User).limit(1))
        user = result.scalar_one_or_none()

        if not user:
            print("No user found. Please run create_admin.py first.")
            return

        print(f"Generating 50 meetings for user: {user.email}")

        statuses = [MeetingStatus.COMPLETED, MeetingStatus.PROCESSING, MeetingStatus.PENDING, MeetingStatus.FAILED]
        titles = [
            "Weekly Sync", "Project X Kickoff", "Budget Review", "Tech Talk: FastAPI",
            "Design Brainstorm", "Customer Feedback Session", "HR Interview", "1-on-1 with Manager",
            "Marketing Strategy", "Sprint Planning", "Retrospective", "Architecture Review"
        ]

        for i in range(50):
            created_at = datetime.utcnow() - timedelta(days=random.randint(0, 30), hours=random.randint(0, 23))
            meeting = Meeting(
                id=uuid.uuid4(),
                user_id=user.id,
                title=f"{random.choice(titles)} #{i+1}",
                summary=f"This is a mock summary for meeting number {i+1}.",
                status=random.choice(statuses),
                audio_url=f"mock/audio_{i}.mp3",
                is_public=random.choice([True, False]),
                created_at=created_at,
                payload={
                    "topics": [],
                    "participants": [],
                    "transcript": []
                }
            )
            session.add(meeting)

        await session.commit()
        print("Successfully generated 50 mock meetings.")

if __name__ == "__main__":
    asyncio.run(generate_mock_meetings())
