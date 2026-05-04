import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING, Any

import aioboto3
from fastapi import UploadFile

from app.core.config import settings

if TYPE_CHECKING:
    pass


class S3Service:
    def __init__(self):
        self.session = aioboto3.Session()
        self.config: dict[str, Any] = {
            "endpoint_url": settings.MINIO_ENDPOINT,
            "aws_access_key_id": settings.MINIO_ROOT_USER,
            "aws_secret_access_key": settings.MINIO_ROOT_PASSWORD,
            "use_ssl": False,
        }
        self.bucket = settings.MINIO_BUCKET_NAME

    async def upload_file(self, file: UploadFile, user_id: uuid.UUID) -> str:
        """
        Загружает файл в MinIO и возвращает путь (object_name).
        """
        filename = file.filename or "unknown"
        ext = filename.split(".")[-1] if "." in filename else "bin"
        random_name = f"{uuid.uuid4()}.{ext}"

        now = datetime.now(timezone.utc)
        year = now.strftime("%Y")
        month = now.strftime("%m")

        object_name = f"users/{str(user_id)}/{year}/{month}/{random_name}"

        async with self.session.client("s3", **self.config) as client:  # type: ignore[reportGeneralTypeIssues]
            await client.upload_fileobj(
                file.file,
                self.bucket,
                object_name,
            )

        return object_name

    async def get_presigned_url(self, object_name: str) -> str:
        """
        Генерирует временную ссылку на скачивание (для фронта)
        """
        async with self.session.client("s3", **self.config) as client:  # type: ignore[reportGeneralTypeIssues]
            url = await client.generate_presigned_url(
                "get_object",
                Params={"Bucket": self.bucket, "Key": object_name},
                ExpiresIn=3600,
            )

        if settings.S3_PUBLIC_URL and "minio:9000" in url:
            return url.replace(
                "minio:9000", settings.S3_PUBLIC_URL.replace("http://", "")
            )

        return url


s3_client = S3Service()
