import asyncio
import logging
import os
import tempfile
import uuid
from typing import Any

import aioboto3

from app.core.config import settings
from app.db.session import AsyncSessionLocal
from app.ml_engine.audio_processor import AudioProcessor
from app.ml_engine.audio_processor_mock import AudioProcessorMock
from app.ml_engine.text_analyzer import TextAnalyzer
from app.ml_engine.text_analyzer_mock import TextAnalyzerMock
from app.models.meeting import Meeting, MeetingStatus

logger = logging.getLogger("app.tasks")


async def _download_from_s3(object_name: str) -> str:
    """
    Скачивает файл из S3 во временную папку.
    """
    session = aioboto3.Session()
    config: dict[str, Any] = {
        "endpoint_url": settings.MINIO_ENDPOINT,
        "aws_access_key_id": settings.MINIO_ROOT_USER,
        "aws_secret_access_key": settings.MINIO_ROOT_PASSWORD,
        "use_ssl": False,
    }

    ext = object_name.split(".")[-1] if "." in object_name else "bin"
    with tempfile.NamedTemporaryFile(delete=False, suffix=f".{ext}") as tmp:
        temp_path = tmp.name

    async with session.client("s3", **config) as s3:  # type: ignore[reportGeneralTypeIssues]
        logger.info(f"Downloading {object_name} from S3...")
        await s3.download_file(settings.MINIO_BUCKET_NAME, object_name, temp_path)

    return temp_path


async def run_meeting_analysis(meeting_id: uuid.UUID, filename: str) -> None:
    """
    Фоновая задача: S3 -> Local WhisperX (GPU) -> Local LLM (GPU) -> DB
    Или Mock -> Mock -> DB в режиме разработки.
    """
    logger.info(f"Starting analysis pipeline for meeting {meeting_id}")
    logger.info(f"ML Mocks enabled: {settings.USE_ML_MOCKS}")
    temp_path = None

    async with AsyncSessionLocal() as db:
        # 1. Получаем объект митинга
        meeting = await db.get(Meeting, meeting_id)
        if not meeting:
            logger.error(f"Meeting {meeting_id} not found.")
            return

        # 2. Ставим статус PROCESSING
        meeting.status = MeetingStatus.PROCESSING
        await db.commit()

        try:
            if settings.USE_ML_MOCKS:
                # --- MOCK РЕЖИМ ---
                # Не скачиваем файл, используем mock-данные
                logger.info("Using MOCK pipeline (no ML)")

                # Этап 1: Mock Audio Processor
                audio_proc = AudioProcessorMock()
                logger.info("Phase 1: Running Mock Audio Processor")
                audio_result = await audio_proc.process("mock_path")

                # Этап 2: Mock Text Analyzer
                text_analyzer = TextAnalyzerMock()
                logger.info("Phase 2: Running Mock Text Analyzer")
                analysis_result = await text_analyzer.analyze(
                    audio_result["text_with_speakers"]
                )

            else:
                # --- REAL ML PIPELINE ---
                # 3. Скачиваем файл
                temp_path = await _download_from_s3(meeting.audio_url)

                # Этап 1: WhisperX (Транскрибация + Диаризация)
                audio_proc = AudioProcessor()
                logger.info(f"Phase 1: Running WhisperX on {temp_path}")
                audio_result = await asyncio.to_thread(audio_proc.process, temp_path)

                # Этап 2: Local LLM (Анализ текста)
                text_analyzer = TextAnalyzer()
                logger.info("Phase 2: Running LLM Analysis")
                analysis_result = await asyncio.to_thread(
                    text_analyzer.analyze, audio_result["text_with_speakers"]
                )

            # 4. Сохраняем результат в БД
            meeting.payload = {
                "participants": [
                    {"id": p, "name": p}
                    for p in {s["speakerId"] for s in audio_result["segments"]}
                ],
                "transcript": audio_result["segments"],
                "topics": analysis_result.get("topics", []),
                "decisions": analysis_result.get("decisions", []),
            }
            meeting.summary = analysis_result.get("summary", "")
            meeting.status = MeetingStatus.COMPLETED

            logger.info(f"Analysis completed successfully for {meeting_id}")

        except Exception as e:
            logger.error(f"Analysis failed for {meeting_id}: {str(e)}", exc_info=True)
            meeting.status = MeetingStatus.FAILED
            meeting.error_message = str(e)

        finally:
            # 5. Очистка временного файла (только для реального ML)
            if temp_path and os.path.exists(temp_path):
                try:
                    os.remove(temp_path)
                except Exception as cleanup_error:
                    logger.warning(f"Failed to remove temp file: {cleanup_error}")

            await db.commit()
