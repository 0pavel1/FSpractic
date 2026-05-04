# Meeting AI Backend

Быстрый старт для разработки с использованием mock-режима (без тяжелых ML зависимостей).

## Требования

- Python 3.10+
- Docker & Docker Compose
- Node.js 18+ (для фронтенда)

## Быстрый старт (Mock режим)

### 1. Запуск БД и MinIO

```bash
# Только БД и S3 хранилище
docker-compose --profile db-only up -d
```

### 2. Установка зависимостей

```bash
cd back
pip install -r requirements.txt
```

### 3. Настройка окружения

```bash
# Скопируйте пример
cp .env.example .env

# Отредактируйте при необходимости (по умолчанию уже настроено)
```

### 4. Применение миграций

```bash
# Создайте новые миграции (если изменились модели)
alembic revision --autogenerate -m "Description"

# Примените миграции
alembic upgrade head
```

### 5. Запуск сервера

```bash
# Режим разработки с auto-reload
uvicorn app.main:app --reload

# Или обычный запуск
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## Docker режим

### Запуск всего стека:

```bash
# Mock режим (быстро)
docker-compose --profile all up -d

# С реальным ML (медленно, требует GPU)
INSTALL_ML=true USE_ML_MOCKS=false docker-compose --profile all up -d
```

### Остановка:

```bash
docker-compose --profile all down
```

## Проверка

### API Docs
Откройте http://localhost:8000/docs

### Health Check
```bash
curl http://localhost:8000/health
```

### MinIO Console
Откройте http://localhost:9011 (логин: minioadmin, пароль: minioadmin)

## Линтеры

```bash
# Ruff (linting)
ruff check app alembic

# Pyright (type checking)
pyright app
```

## Структура проекта

```
back/
├── app/
│   ├── api/              # API endpoints
│   ├── core/             # Конфигурация, безопасность
│   ├── db/               # DB сессии
│   ├── ml_engine/        # ML процессоры (real + mock)
│   ├── models/           # SQLAlchemy модели
│   ├── schemas/          # Pydantic схемы
│   └── services/         # Бизнес-логика
├── alembic/              # Миграции БД
├── .env                  # Переменные окружения
├── .env.example          # Пример окружения
└── requirements.txt      # Зависимости
```

## Mock vs Real ML

### Mock режим (по умолчанию)
- ✅ Быстрая разработка
- ✅ Не требует GPU
- ✅ Не требует тяжелых зависимостей
- ❌ Возвращает тестовые данные

### Real ML режим
- ✅ Реальная транскрибация и анализ
- ✅ Полнофункциональный pipeline
- ❌ Требует GPU (CUDA)
- ❌ Требует whisperx, llama-cpp-python
- ❌ Долгая обработка

## Переключение режимов

В `.env`:
```bash
USE_ML_MOCKS=true    # Mock режим
USE_ML_MOCKS=false   # Real ML режим
```

## Troubleshooting

### Ошибка подключения к БД
Убедитесь, что Docker контейнеры запущены:
```bash
docker-compose --profile db-only ps
```

### Ошибка S3
Проверьте, что MinIO доступен:
```bash
curl http://localhost:9010/minio/health/live
```

### Миграции не применяются
```bash
# Откатить последнюю миграцию
alembic downgrade -1

# Применить заново
alembic upgrade head
```
