from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "MeetingIntel API"

    # DB
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: int = 5455
    POSTGRES_DB: str = "meeting_db"

    @property
    def DATABASE_URL(self) -> str:
        return f"postgresql+asyncpg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_SERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"

    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30  # 30 минут для access токена
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30  # 30 дней для refresh токена

    # MinIO / S3
    MINIO_ROOT_USER: str = "minioadmin"
    MINIO_ROOT_PASSWORD: str = "minioadmin"
    MINIO_ENDPOINT: str = "http://localhost:9010"
    MINIO_BUCKET_NAME: str = "meeting-videos"
    # Публичный URL для генерации presigned_url (для локальной разработки - localhost:9010)
    S3_PUBLIC_URL: str = "http://localhost:9010"

    # ML
    HUGGING_FACE_TOKEN: str = ""
    USE_ML_MOCKS: bool = True  # Флаг для использования mock-реализаций ML

    CORS_ORIGINS: list[str] = [
        "http://localhost",
        "http://localhost:5173",
    ]

    LOG_LEVEL: str = "INFO"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
        env_prefix="",
        env_nested_delimiter="__",
        env_ignore_empty=False,
        env_parse_none_str=None,
        env_parse_enums=False,
    )


settings = Settings()
