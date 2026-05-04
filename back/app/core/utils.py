import gc
import logging

logger = logging.getLogger(__name__)


def cleanup_gpu():
    """
    Выполняет глубокую очистку видеопамяти и оперативной памяти.

    Используется между этапами ML-пайплайна для предотвращения CUDA Out Of Memory.
    Последовательно запускает сборщик мусора Python и очищает кэш аллокатора PyTorch.
    """
    gc.collect()
    try:
        import torch

        if torch.cuda.is_available():
            torch.cuda.empty_cache()
            torch.cuda.ipc_collect()
    except ImportError:
        pass  # torch не установлен (режим mock)
    logger.debug("GPU VRAM cache cleared successfully.")
