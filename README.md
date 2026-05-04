# 🚀 Meeting AI - Quick Start Guide

## ✅ Что было сделано

### Refactoring Iteration 01
- [x] Mock режим для ML компонентов
- [x] Docker Compose profiles для удобного переключения
- [x] SQLAlchemy модели обновлены до `Mapped`/`mapped_column`
- [x] Все линтеры проходят без ошибок
- [x] Миграции Alembic созданы и применены
- [x] Бэкенд запущен и работает

---

## 📋 Текущий статус

**Backend:** ✅ Запущен на http://localhost:8000  
**Database:** ✅ PostgreSQL на порту 5455  
**MinIO:** ✅ S3-хранилище на http://localhost:9010  
**ML Mode:** ✅ Mock (быстрый, без GPU)

---

## 🔧 Команды для управления

### Docker сервисы

```bash
# Запустить БД и MinIO
docker-compose --profile db-only up -d

# Остановить всё
docker-compose --profile all down

# Пересоздать БД (удалить данные)
docker-compose --profile db-only down -v
docker-compose --profile db-only up -d
```

### Backend

```bash
# Запустить локально (из папки back/)
uvicorn app.main:app --reload

# Запустить в Docker (mock режим)
USE_ML_MOCKS=true docker-compose --profile all up -d

# Запустить в Docker (real ML с GPU)
INSTALL_ML=true USE_ML_MOCKS=false docker-compose --profile all up -d
```

### Миграции

```bash
# Создать новую миграцию
alembic revision --autogenerate -m "description"

# Применить миграции
alembic upgrade head

# Откатить миграцию
alembic downgrade -1
```

### Линтеры

```bash
# Проверка кода
ruff check app alembic

# Проверка типов
pyright app
```

---

## 🌐 API Endpoints

- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc
- **Health Check:** http://localhost:8000/health
- **MinIO Console:** http://localhost:9011 (minioadmin/minioadmin)

---

## 📁 Структура проекта

```
copy proj/
├── back/                      # Backend (FastAPI)
│   ├── app/
│   │   ├── api/              # API endpoints
│   │   ├── core/             # Конфигурация
│   │   ├── db/               # DB сессии
│   │   ├── ml_engine/        # ML (real + mock)
│   │   ├── models/           # SQLAlchemy модели
│   │   ├── schemas/          # Pydantic схемы
│   │   └── services/         # Бизнес-логика
│   ├── alembic/              # Миграции БД
│   ├── .env                  # Переменные окружения
│   └── requirements.txt      # Зависимости
│
├── front/                     # Frontend (React + Vite)
│   └── ...
│
└── docker-compose.yml         # Docker конфигурация
```

---

## ⚙️ Переключение режимов

### Mock режим (по умолчанию)
Быстрая разработка без тяжелых ML зависимостей:

```bash
# .env
USE_ML_MOCKS=true
```

### Real ML режим
Для продакшена с GPU:

```bash
# .env
USE_ML_MOCKS=false

# Docker
INSTALL_ML=true docker-compose --profile all up -d
```

---

## 🐛 Troubleshooting

### Бэкенд не запускается
1. Проверьте, что БД запущена: `docker-compose --profile db-only ps`
2. Проверьте `.env` файл (POSTGRES_SERVER=localhost)
3. Проверьте логи: посмотрите вывод uvicorn

### Ошибка подключения к БД
```bash
# Перезапустите БД
docker-compose --profile db-only restart db

# Проверьте логи
docker logs meeting_db
```

### Миграции не применяются
```bash
# Сбросьте таблицу миграций
docker exec -i meeting_db psql -U postgres -d meeting_db -c "DROP TABLE IF EXISTS alembic_version;"

# Примените заново
alembic upgrade head
```

---

## 📝 Следующие шаги

1. ✅ ~~Backend setup~~ ЗАВЕРШЕНО
2. ⏳ Frontend интеграция
3. ⏳ Тестирование mock pipeline
4. ⏳ Добавление реальных ML моделей
