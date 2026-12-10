from pathlib import Path
from typing import BinaryIO, Tuple
from uuid import uuid4

from fastapi import HTTPException, status


ALLOWED_EXTENSIONS = {"pdf", "png", "jpg", "jpeg"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpg",
    "image/jpeg",
}
MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024
UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "uploads"


class LocalDocumentStorage:
    def __init__(self, upload_root: Path = UPLOAD_ROOT) -> None:
        self.upload_root = upload_root

    def validate_file(self, original_filename: str, mime_type: str) -> str:
        suffix = Path(original_filename or "").suffix.lower().lstrip(".")

        if suffix not in ALLOWED_EXTENSIONS or mime_type not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported file type. Allowed types: PDF, PNG, JPG, JPEG",
            )

        return suffix

    def build_filename(self, extension: str) -> str:
        return f"{uuid4().hex}.{extension}"

    def read_upload(self, file: BinaryIO) -> bytes:
        content = file.read(MAX_FILE_SIZE_BYTES + 1)
        if len(content) > MAX_FILE_SIZE_BYTES:
            raise HTTPException(status_code=413, detail="File size exceeds 25 MB limit")
        if not content:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file cannot be empty",
            )
        return content

    def save(
        self,
        patient_id: int,
        filename: str,
        file: BinaryIO,
    ) -> Tuple[str, int]:
        patient_dir = self.upload_root / str(patient_id)
        patient_dir.mkdir(parents=True, exist_ok=True)
        destination = patient_dir / filename

        file_size = 0
        try:
            with destination.open("wb") as output:
                while chunk := file.read(1024 * 1024):
                    file_size += len(chunk)
                    if file_size > MAX_FILE_SIZE_BYTES:
                        raise HTTPException(
                            status_code=413,
                            detail="File size exceeds 25 MB limit",
                        )
                    output.write(chunk)
        except Exception:
            destination.unlink(missing_ok=True)
            raise

        if file_size == 0:
            destination.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file cannot be empty",
            )

        return str(destination.relative_to(self.upload_root.parent)), file_size

    def delete(self, storage_path: str) -> None:
        path = self.upload_root.parent / storage_path
        try:
            path.relative_to(self.upload_root)
        except ValueError:
            return
        path.unlink(missing_ok=True)


document_storage = LocalDocumentStorage()
