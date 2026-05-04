import asyncio
import logging
from typing import Any

logger = logging.getLogger(__name__)


class TextAnalyzerMock:
    """
    Mock-реализация TextAnalyzer для разработки и тестирования.
    Имитирует анализ текста без реального ML.
    """

    async def analyze(self, transcript_text: str) -> dict[str, Any]:
        """
        Имитирует анализ текста с задержкой.

        Args:
            transcript_text: Текст транскрибации (игнорируется в mock режиме).

        Returns:
            Dict с mock-данными анализа.
        """
        logger.info(f"[MOCK] Analyzing text: {transcript_text[:50]}...")
        # Имитация задержки обработки (2 секунды)
        await asyncio.sleep(2)

        return {
            "summary": (
                "Совещание было посвящено планированию разработки на следующий квартал. "
                "Участники обсудили предложения по улучшению архитектуры проекта и "
                "приняли решение зафиксировать основные технические решения."
            ),
            "topics": [
                {
                    "id": "topic_1",
                    "title": "Планирование разработки",
                    "tags": ["planning", "development"],
                    "decisions": [
                        {
                            "id": "decision_1",
                            "title": "Начать совещание с обсуждения плана",
                            "status": "pending",
                        }
                    ],
                    "summary": "Обсуждение плана разработки на квартал",
                    "transcriptSegmentIds": ["0", "1"],
                },
                {
                    "id": "topic_2",
                    "title": "Улучшение архитектуры",
                    "tags": ["architecture", "refactoring"],
                    "decisions": [
                        {
                            "id": "decision_2",
                            "title": "Рассмотреть предложения по архитектуре",
                            "status": "pending",
                        }
                    ],
                    "summary": "Предложения по улучшению архитектуры",
                    "transcriptSegmentIds": ["2", "3"],
                },
            ],
            "decisions": [
                "Начать совещание с обсуждения плана разработки",
                "Рассмотреть предложения по улучшению архитектуры",
            ],
        }
        # return {
        #     "summary": (
        #         "Рабочая встреча команды разработки, посвященная статусу спринта и техническим долгам. "
        #         "Основные темы: задержка интеграции платежного шлюза, переход на Redis Streams для системы уведомлений "
        #         "и оптимизация производительности поиска в панели администратора. Согласован перенос релиза на понедельник."
        #     ),
        #     "topics": [
        #         {
        #             "id": "topic_status",
        #             "title": "Статус спринта и платежный шлюз",
        #             "tags": ["sprint", "blocker", "payments"],
        #             "decisions": [
        #                 {
        #                     "id": "dec_1",
        #                     "title": "Перенос релиза на понедельник",
        #                     "status": "approved",
        #                 },
        #                 {
        #                     "id": "dec_2",
        #                     "title": "Доработка заголовков верификации API",
        #                     "status": "in_progress",
        #                 },
        #             ],
        #             "summary": "Интеграция с платежным шлюзом задерживается из-за изменений в API на стороне провайдера.",
        #             "transcriptSegmentIds": ["1", "2", "3", "4", "5"],
        #         },
        #         {
        #             "id": "topic_infra",
        #             "title": "Архитектура уведомлений",
        #             "tags": ["infrastructure", "redis", "scalability"],
        #             "decisions": [
        #                 {
        #                     "id": "dec_3",
        #                     "title": "Использование Redis Streams",
        #                     "status": "decided",
        #                 },
        #                 {
        #                     "id": "dec_4",
        #                     "title": "Миграция данных в следующем спринте",
        #                     "status": "planned",
        #                 },
        #             ],
        #             "summary": "Принято решение внедрить Redis Streams для повышения надежности доставки уведомлений.",
        #             "transcriptSegmentIds": ["6", "7", "8"],
        #         },
        #         {
        #             "id": "topic_perf",
        #             "title": "Оптимизация поиска",
        #             "tags": ["performance", "database", "sql"],
        #             "decisions": [
        #                 {
        #                     "id": "dec_5",
        #                     "title": "Анализ запросов через EXPLAIN ANALYZE",
        #                     "status": "assigned",
        #                 }
        #             ],
        #             "summary": "Выявлены проблемы с производительностью поиска в админке из-за сложных SQL-запросов.",
        #             "transcriptSegmentIds": ["9", "10", "11"],
        #         },
        #     ],
        #     "decisions": [
        #         "Сдвинуть дату публичного релиза на понедельник.",
        #         "Реализовать поддержку новых заголовков в платежном шлюзе.",
        #         "Подготовить план миграции на Redis Streams.",
        #         "Провести профилирование базы данных для ускорения админки.",
        #     ],
        # }
