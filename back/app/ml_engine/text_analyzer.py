import json
import logging
import os
import re
from typing import Any

from app.core.utils import cleanup_gpu

logger = logging.getLogger(__name__)


class TextAnalyzer:
    """
    Сервис анализа текста с использованием локальной LLM (Mistral/Llama).

    Использует библиотеку llama-cpp-python для эффективного запуска квантованных
    GGUF моделей на GPU.
    """

    def __init__(self, model_path: str = "/app/models/glm_4.7_flash.gguf"):
        self.model_path = model_path
        # Подбираем под 12GB VRAM и модель 18GB.
        # Если падает — уменьшай до 25. Если влезает — увеличивай до 40.
        self.n_gpu_layers = 30

    def analyze(self, transcript_text: str) -> dict[str, Any]:
        logger.info(f"Loading heavy model {self.model_path}...")

        llm = None
        try:
            import llama_cpp
            from llama_cpp import Llama

            # Определяем количество ядер для докера
            # В контейнере os.cpu_count() вернет доступные ядра
            threads = os.cpu_count() or 4

            llm = Llama(
                model_path=self.model_path,
                # --- Контекст (твое -c 8192) ---
                n_ctx=8192,
                # --- Split Inference (GPU + CPU) ---
                n_gpu_layers=self.n_gpu_layers,
                # --- Flash Attention (твое -fa 1) ---
                # Значительно ускоряет обработку длинных текстов на RTX 3060
                flash_attn=True,
                # --- KV Cache Quantization (твои -ctk q8_0 и -ctv q8_0) ---
                # Сжимает кэш контекста. Критично для 8k контекста на 12GB VRAM!
                # Без этого контекст 8к занял бы ~2-3 ГБ VRAM, с этим — ~1 ГБ.
                type_k=llama_cpp.LLAMA_GGML_TYPE_Q8_0,
                type_v=llama_cpp.LLAMA_GGML_TYPE_Q8_0,
                # --- Настройки потоков (Решение проблемы "одного ядра") ---
                # n_threads - для генерации токенов
                # n_threads_batch - для обработки промпта (самое важное для анализа текста)
                n_threads=threads,
                n_threads_batch=threads,
                # Прочие оптимизации
                n_batch=512,  # Размер батча для промпта
                verbose=True,  # Оставляем, чтобы видеть в логах нагрузку
            )

            prompt = self._build_prompt(transcript_text)

            output = llm(
                prompt,
                max_tokens=2048,
                temperature=0.3,
                stop=["<|endoftext|>", "<|user|>"],
            )

            raw_text = output["choices"][0]["text"]
            return self._extract_json(raw_text)

        except Exception as e:
            logger.error(f"LLM Analysis failed: {e}")
            return {"summary": "Analysis failed", "topics": [], "decisions": []}
        finally:
            if llm:
                del llm
            cleanup_gpu()

    def _build_prompt(self, text: str) -> str:
        """
        Промпт разрешает модели сначала подумать, а потом выдать JSON.
        """
        return f"""[INST]
            You are an expert meeting analyst.
            Analyze the transcript below.

            Step 1: Think carefully about the main events, subtle decisions, and speakers' intent.
            Step 2: Generate a Valid JSON object at the very end of your response.

            The JSON must have this structure:
            {{
            "summary": "Detailed summary...",
            "topics": ["topic 1", "topic 2"],
            "decisions": ["decision 1", "decision 2"]
            }}

            Transcript:
            {text}
            [/INST]
            """

    def _extract_json(self, text: str) -> dict[str, Any]:
        """
        Ищет JSON-объект в ответе модели, игнорируя "мысли" в начале.
        """
        try:
            # 1. Пробуем найти JSON блок между фигурными скобками
            # Ищем от первой { до последней }
            match = re.search(r"(\{.*\})", text, re.DOTALL)
            if match:
                json_str = match.group(1)
                return json.loads(json_str)

            # 2. Если не нашли, пробуем распарсить весь текст (вдруг она выдала только JSON)
            return json.loads(text)

        except json.JSONDecodeError:
            logger.warning("Failed to parse JSON directly. Attempting fix...")
            # Можно добавить более сложную логику восстановления JSON
            return {"summary": "Error parsing model output", "raw_output": text[:200]}
