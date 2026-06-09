"""AWS S3 storage service for PDF files."""

import uuid
from typing import Optional
import structlog
import boto3
from botocore.exceptions import ClientError, NoCredentialsError

from app.core.config import settings

logger = structlog.get_logger()


class S3Service:
    def __init__(self):
        self._client = None

    @property
    def client(self):
        if self._client is None:
            try:
                self._client = boto3.client(
                    "s3",
                    region_name=settings.AWS_REGION,
                    aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                    aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                )
            except NoCredentialsError:
                logger.warning("AWS credentials not configured. S3 upload disabled.")
                self._client = None
        return self._client

    async def upload_pdf(
        self,
        file_bytes: bytes,
        original_filename: str,
        owner_id: str,
    ) -> Optional[tuple[str, str]]:
        """
        Upload PDF to S3.
        Returns (s3_key, presigned_url) or None if S3 not configured.
        """
        if not self.client or not settings.AWS_ACCESS_KEY_ID:
            logger.info("S3 not configured, skipping upload")
            return None

        s3_key = f"documents/{owner_id}/{uuid.uuid4()}/{original_filename}"

        try:
            self.client.put_object(
                Bucket=settings.S3_BUCKET_NAME,
                Key=s3_key,
                Body=file_bytes,
                ContentType="application/pdf",
                Metadata={"owner_id": owner_id, "original_filename": original_filename},
            )
            url = self._generate_presigned_url(s3_key)
            logger.info("Uploaded to S3", key=s3_key)
            return s3_key, url
        except ClientError as e:
            logger.error("S3 upload failed", error=str(e))
            return None

    def _generate_presigned_url(self, s3_key: str, expires: int = 3600) -> str:
        try:
            return self.client.generate_presigned_url(
                "get_object",
                Params={"Bucket": settings.S3_BUCKET_NAME, "Key": s3_key},
                ExpiresIn=expires,
            )
        except ClientError:
            return f"https://{settings.S3_BUCKET_NAME}.s3.{settings.AWS_REGION}.amazonaws.com/{s3_key}"

    async def delete_file(self, s3_key: str):
        if not self.client:
            return
        try:
            self.client.delete_object(Bucket=settings.S3_BUCKET_NAME, Key=s3_key)
            logger.info("Deleted from S3", key=s3_key)
        except ClientError as e:
            logger.error("S3 delete failed", error=str(e))

    async def get_download_url(self, s3_key: str) -> Optional[str]:
        if not self.client:
            return None
        return self._generate_presigned_url(s3_key, expires=900)


s3_service = S3Service()
