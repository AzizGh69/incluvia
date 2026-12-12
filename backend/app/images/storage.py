"""Where the images are kept: a folder in local development, an S3-compatible service online."""

from functools import lru_cache
from pathlib import Path
from typing import Protocol

from app.config import settings
from app.errors import ApiError


class StorageError(Exception):
    """The storage did not answer, or refused."""


class ImageStore(Protocol):
    def save(self, key: str, data: bytes) -> None: ...

    def read(self, key: str) -> bytes | None: ...

    def delete(self, key: str) -> None: ...


class FolderStore:
    def __init__(self, folder: Path):
        self.folder = folder

    def save(self, key: str, data: bytes) -> None:
        try:
            self.folder.mkdir(parents=True, exist_ok=True)
            (self.folder / key).write_bytes(data)
        except OSError as error:
            raise StorageError from error

    def read(self, key: str) -> bytes | None:
        try:
            return (self.folder / key).read_bytes()
        except FileNotFoundError:
            return None
        except OSError as error:
            raise StorageError from error

    def delete(self, key: str) -> None:
        try:
            (self.folder / key).unlink(missing_ok=True)
        except OSError as error:
            raise StorageError from error


class S3Store:
    """The bucket must be private: images are read through the API, which checks that the review is visible."""

    def __init__(self, client, bucket: str):
        self.client = client
        self.bucket = bucket

    def _call(self, name: str, **arguments):
        from botocore.exceptions import BotoCoreError, ClientError

        try:
            return getattr(self.client, name)(Bucket=self.bucket, **arguments)
        except ClientError as error:
            if error.response.get("Error", {}).get("Code") in ("NoSuchKey", "404"):
                return None
            raise StorageError from error
        except BotoCoreError as error:
            raise StorageError from error

    def save(self, key: str, data: bytes) -> None:
        self._call("put_object", Key=key, Body=data, ContentType="image/jpeg")

    def read(self, key: str) -> bytes | None:
        from botocore.exceptions import BotoCoreError

        answer = self._call("get_object", Key=key)
        try:
            return answer["Body"].read() if answer else None
        except BotoCoreError as error:  # The connection was cut while reading.
            raise StorageError from error

    def delete(self, key: str) -> None:
        self._call("delete_object", Key=key)


@lru_cache(maxsize=1)
def _s3_store() -> S3Store:
    import boto3  # slow to import, and only needed online
    from botocore.config import Config

    client = boto3.client(
        "s3",
        endpoint_url=settings.s3_endpoint or None,
        region_name=settings.s3_region,
        aws_access_key_id=settings.s3_access_key.get_secret_value(),
        aws_secret_access_key=settings.s3_secret_key.get_secret_value(),
        # The checksum settings keep services other than Amazon working.
        config=Config(
            connect_timeout=5, read_timeout=15, retries={"total_max_attempts": 2},
            request_checksum_calculation="when_required", response_checksum_validation="when_required",
        ),
    )
    return S3Store(client, settings.s3_bucket)


def images_unavailable() -> ApiError:
    return ApiError(503, "images_unavailable", "Images cannot be used for now. A review without an image still works.")


def get_image_store() -> ImageStore | None:
    """None when no storage is set online: a hosted server can lose its own files at each restart."""
    if settings.s3_bucket:
        return _s3_store()
    kept = settings.environment.lower() == "local" or settings.image_folder_is_kept
    return FolderStore(settings.image_folder) if kept else None
