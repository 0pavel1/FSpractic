import logging
from typing import Any

from app.core.config import settings

logger = logging.getLogger(__name__)


class AudioProcessor:
    """
    Сервис для высококачественной обработки аудио с использованием WhisperX.

    Реализует три этапа:
    1. Транскрибация (Whisper Large-v3)
    2. Forced Alignment (для точных временных меток)
    3. Diarization (разделение по спикерам через Pyannote)
    """

    def __init__(self, device: str = "cuda", compute_type: str = "float16"):
        self.device = device
        self.compute_type = compute_type
        self.hf_token = settings.HUGGING_FACE_TOKEN

    def process(self, audio_path: str) -> dict[str, Any]:
        """
        Запускает последовательный пайплайн обработки аудио.

        Args:
            audio_path: Путь к локальному аудиофайлу.

        Returns:
            Dict содержащий список сегментов с speakerId и полный текст.
        """
        import whisperx

        from app.core.utils import cleanup_gpu

        audio = whisperx.load_audio(audio_path)

        # 1. Транскрибация
        logger.info("Starting transcription (Large-v3)...")
        model = whisperx.load_model(
            "large-v3", self.device, compute_type=self.compute_type
        )
        result = model.transcribe(audio, batch_size=8)
        del model
        cleanup_gpu()

        # 2. Выравнивание (Alignment)
        logger.info("Starting alignment...")
        model_a, metadata = whisperx.load_align_model(
            language_code=result["language"], device=self.device
        )
        result = whisperx.align(
            result["segments"],
            model_a,
            metadata,
            audio,
            self.device,
            return_char_alignments=False,
        )
        del model_a
        cleanup_gpu()

        # 3. Диаризация (Diarization)
        logger.info("Starting speaker diarization...")
        diarize_model = whisperx.DiarizationPipeline(
            use_auth_token=self.hf_token, device=self.device
        )
        diarize_segments = diarize_model(audio)

        # Присваиваем спикеров словам и сегментам
        final_result = whisperx.assign_word_speakers(diarize_segments, result)
        del diarize_model
        cleanup_gpu()

        return self._format_results(final_result)

    def _format_results(self, result: dict[str, Any]) -> dict[str, Any]:
        """Преобразует сырой вывод WhisperX в формат приложения."""
        segments: list[dict[str, Any]] = []
        full_text_parts: list[str] = []

        for i, seg in enumerate(result["segments"]):
            speaker = seg.get("speaker", "UNKNOWN_SPEAKER")
            text = seg["text"].strip()

            segments.append(
                {
                    "id": str(i),
                    "speakerId": speaker,
                    "text": text,
                    "startTime": seg["start"],
                    "endTime": seg["end"],
                }
            )
            full_text_parts.append(f"{speaker}: {text}")

        return {"segments": segments, "text_with_speakers": "\n".join(full_text_parts)}
