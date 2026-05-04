from datetime import datetime
from typing import Literal

from pydantic import UUID4, BaseModel, Field


# --- Вспомогательные типы (копии из фронтенда) ---
class Speaker(BaseModel):
    id: str
    name: str


class TranscriptSegment(BaseModel):
    id: str
    speakerId: str
    text: str
    startTime: float
    endTime: float


class Decision(BaseModel):
    id: str
    title: str
    status: Literal["accepted", "rejected", "pending"]


class Topic(BaseModel):
    id: str
    title: str
    tags: list[str]
    decisions: list[Decision]
    summary: str | None = None
    transcriptSegmentIds: list[str]


# --- API Schemas ---
class MeetingBase(BaseModel):
    title: str


class MeetingListResponse(BaseModel):
    """Облегченная версия для списка"""

    id: UUID4
    userId: UUID4 = Field(
        validation_alias="user_id", serialization_alias="userId"
    )
    title: str
    summary: str | None = None
    createdAt: datetime = Field(
        validation_alias="created_at", serialization_alias="createdAt"
    )
    status: str

    class Config:
        from_attributes = True
        populate_by_name = True


class MeetingPaginationResponse(BaseModel):
    items: list[MeetingListResponse]
    total: int
    skip: int
    limit: int


class MeetingDetailResponse(MeetingListResponse):
    """Полная версия"""

    audioUrl: str  # Это будет presigned URL
    participants: list[Speaker] = []
    transcript: list[TranscriptSegment] = []
    topics: list[Topic] = []
    isPublic: bool = True

    class Config:
        from_attributes = True
        populate_by_name = True


# Schema для публичного доступа
class MeetingPublicResponse(MeetingListResponse):
    """Публичная версия для sharing"""

    audioUrl: str
    participants: list[Speaker] = []
    transcript: list[TranscriptSegment] = []
    topics: list[Topic] = []

    class Config:
        from_attributes = True
        populate_by_name = True


# Schema для toggle public/private
class MeetingShareToggle(BaseModel):
    isPublic: bool


class DecisionUpdate(BaseModel):
    status: Literal["accepted", "rejected", "pending"]
