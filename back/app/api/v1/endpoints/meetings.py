import uuid
from typing import Any, cast

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    HTTPException,
    UploadFile,
)
from sqlalchemy import desc, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm.attributes import flag_modified

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.meeting import Meeting, MeetingStatus
from app.models.user import User
from app.schemas.meeting import (
    DecisionUpdate,
    MeetingDetailResponse,
    MeetingListResponse,
    MeetingPaginationResponse,
    MeetingPublicResponse,
    MeetingShareToggle,
)
from app.services.s3 import s3_client
from app.services.tasks import run_meeting_analysis

router = APIRouter()


@router.post("/", response_model=MeetingListResponse, status_code=201)
async def create_meeting(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """Загрузить файл и начать анализ."""

    s3_key = await s3_client.upload_file(file, cast(uuid.UUID, current_user.id))

    new_meeting = Meeting(
        title=f"Analysis of {file.filename}",
        user_id=current_user.id,
        audio_url=s3_key,
        status=MeetingStatus.PENDING,
        summary="Processing...",
        payload={},
    )

    db.add(new_meeting)
    await db.commit()
    await db.refresh(new_meeting)

    background_tasks.add_task(
        run_meeting_analysis,
        cast(uuid.UUID, new_meeting.id),
        file.filename or "unknown",
    )

    return new_meeting


@router.get("/", response_model=MeetingPaginationResponse)
async def get_meetings(
    skip: int = 0,
    limit: int = 10,
    search: str | None = None,
    status: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """Список митингов пользователя с пагинацией и фильтрацией."""

    # Базовый запрос
    query = select(Meeting).where(Meeting.user_id == current_user.id)

    # Фильтрация по поиску (title)
    if search:
        query = query.where(Meeting.title.ilike(f"%{search}%"))

    # Фильтрация по статусу
    if status:
        query = query.where(Meeting.status == status)

    # Получаем общее количество элементов
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Применяем пагинацию и сортировку
    stmt = (
        query.order_by(desc(Meeting.created_at))
        .offset(skip)
        .limit(limit)
    )
    result = await db.execute(stmt)
    items = result.scalars().all()

    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit
    }


@router.get("/{meeting_id}", response_model=MeetingDetailResponse)
async def get_meeting_details(
    meeting_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """Полные детали митинга."""
    meeting = await db.get(Meeting, meeting_id)

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    if cast(uuid.UUID, meeting.user_id) != cast(uuid.UUID, current_user.id):
        raise HTTPException(status_code=403, detail="Not enough permissions")

    signed_url = await s3_client.get_presigned_url(cast(str, meeting.audio_url))

    response_data = {
        "id": meeting.id,
        "userId": meeting.user_id,
        "title": meeting.title,
        "summary": meeting.summary,
        "createdAt": meeting.created_at,
        "status": meeting.status,
        "audioUrl": signed_url,
        "isPublic": meeting.is_public,  # Добавляем is_public
        **cast(dict, meeting.payload),  # Распаковываем JSONB
    }

    return response_data


@router.patch("/{meeting_id}/topics/{topic_id}/decisions/{decision_id}")
async def update_decision(
    meeting_id: uuid.UUID,
    topic_id: str,
    decision_id: str,
    update_data: DecisionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Обновление статуса решения (голос)."""
    meeting = await db.get(Meeting, meeting_id)

    if not meeting or cast(uuid.UUID, meeting.user_id) != cast(
        uuid.UUID, current_user.id
    ):
        raise HTTPException(status_code=404, detail="Meeting not found")

    payload = dict(cast(dict, meeting.payload))
    topics = payload.get("topics", [])

    topic_found = False
    decision_found = False

    for topic in topics:
        if topic["id"] == topic_id:
            topic_found = True
            for decision in topic["decisions"]:
                if decision["id"] == decision_id:
                    decision["status"] = update_data.status
                    decision_found = True
                    break
            break

    if not topic_found or not decision_found:
        raise HTTPException(status_code=404, detail="Topic or Decision not found")

    # Обновляем JSONB payload
    meeting.payload = dict(payload)

    flag_modified(meeting, "payload")

    await db.commit()

    updated_topic = next(t for t in payload["topics"] if t["id"] == topic_id)
    return updated_topic


@router.delete("/{meeting_id}", status_code=204)
async def delete_meeting(
    meeting_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    meeting = await db.get(Meeting, meeting_id)
    if meeting and cast(uuid.UUID, meeting.user_id) == cast(uuid.UUID, current_user.id):
        await db.delete(meeting)
        await db.commit()
    return None


@router.get("/public/{meeting_id}", response_model=MeetingPublicResponse)
async def get_public_meeting(
    meeting_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """
    Публичный доступ к митингу по ссылке (для sharing).
    Не требует аутентификации.
    Доступен только если is_public=True.
    """
    meeting = await db.get(Meeting, meeting_id)

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    if not meeting.is_public:
        raise HTTPException(
            status_code=403,
            detail="This meeting is not public. Access denied.",
        )
    signed_url = await s3_client.get_presigned_url(cast(str, meeting.audio_url))
    # Возвращаем данные без audioUrl (только для авторизованных)
    response_data = {
        "id": meeting.id,
        "userId": meeting.user_id,
        "title": meeting.title,
        "summary": meeting.summary,
        "createdAt": meeting.created_at,
        "status": meeting.status,
        "audioUrl": signed_url,
        **cast(dict, meeting.payload),
    }

    return response_data


@router.patch("/{meeting_id}/share")
async def toggle_meeting_sharing(
    meeting_id: uuid.UUID,
    share_data: MeetingShareToggle,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Включить/выключить публичный доступ к митингу.
    Только владелец может изменить статус.
    """
    meeting = await db.get(Meeting, meeting_id)

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    # Проверка: только владелец может изменить sharing статус
    if cast(uuid.UUID, meeting.user_id) != cast(uuid.UUID, current_user.id):
        raise HTTPException(
            status_code=403,
            detail="Only the meeting owner can change sharing settings.",
        )

    meeting.is_public = share_data.isPublic
    await db.commit()

    return {
        "id": meeting.id,
        "isPublic": meeting.is_public,
        "shareUrl": f"/share/{meeting.id}" if meeting.is_public else None,
    }
