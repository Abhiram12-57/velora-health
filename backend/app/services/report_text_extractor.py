from pathlib import Path

from fastapi import HTTPException, status


def _read_text_from_bytes(path: Path) -> str:
    data = path.read_bytes()
    text = data.decode("utf-8", errors="ignore")
    return " ".join(text.split())


def _extract_pdf_text(path: Path) -> str:
    try:
        from pypdf import PdfReader
    except ImportError:
        return _read_text_from_bytes(path)

    reader = PdfReader(str(path))
    text = "\n".join(page.extract_text() or "" for page in reader.pages)
    return " ".join(text.split())


def _extract_image_text(path: Path) -> str:
    try:
        import pytesseract
        from PIL import Image
    except ImportError:
        return (
            "OCR is prepared for this image report, but pytesseract/Pillow is not "
            "configured in this environment yet. Use the stored metadata and "
            "description."
        )

    text = pytesseract.image_to_string(Image.open(path))
    return " ".join(text.split())


def is_ocr_available() -> bool:
    try:
        import pytesseract  # noqa: F401
        from PIL import Image  # noqa: F401
    except ImportError:
        return False
    return True


def extract_report_text(storage_path: str, file_type: str) -> str:
    normalized_path = Path(*storage_path.replace("\\", "/").split("/"))
    path = Path(__file__).resolve().parents[2] / normalized_path

    if not path.exists():
        return "Report file is not available in local storage."

    if file_type == "pdf":
        text = _extract_pdf_text(path)
        return text or "No readable text could be extracted from this PDF."

    if file_type in {"png", "jpg", "jpeg"}:
        if not is_ocr_available():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="OCR is unavailable for image report analysis",
            )
        text = _extract_image_text(path)
        return text or "No readable text could be extracted from this image."

    return "Unsupported report format for text extraction."
