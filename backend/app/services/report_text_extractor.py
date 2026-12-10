import io
import os
import shutil
from pathlib import Path
from typing import Optional
from PIL import Image, ImageEnhance, ImageFilter
from fastapi import HTTPException, status

_rapid_ocr_engine = None


def _get_rapid_ocr_engine():
    global _rapid_ocr_engine
    if _rapid_ocr_engine is None:
        try:
            from rapidocr_onnxruntime import RapidOCR
            _rapid_ocr_engine = RapidOCR()
        except Exception:
            _rapid_ocr_engine = False
    return _rapid_ocr_engine if _rapid_ocr_engine is not False else None


def _find_tesseract_binary() -> Optional[str]:
    env_tess = os.environ.get("TESSERACT_CMD")
    if env_tess and os.path.exists(env_tess):
        return env_tess

    which_tess = shutil.which("tesseract")
    if which_tess:
        return which_tess

    win_paths = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        os.path.expanduser(r"~\AppData\Local\Programs\Tesseract-OCR\tesseract.exe"),
        os.path.expanduser(r"~\AppData\Local\Tesseract-OCR\tesseract.exe"),
    ]
    for p in win_paths:
        if os.path.exists(p):
            return p
    return None


def _preprocess_image_for_ocr(img: Image.Image) -> Image.Image:
    if img.mode not in ("L", "RGB"):
        img = img.convert("RGB")
    gray = img.convert("L")
    if gray.width < 1200 or gray.height < 1200:
        factor = max(1200 / gray.width, 1200 / gray.height)
        gray = gray.resize((int(gray.width * factor), int(gray.height * factor)), Image.Resampling.LANCZOS)
    enhancer = ImageEnhance.Contrast(gray)
    enhanced = enhancer.enhance(1.8)
    return enhanced


def _run_ocr_on_pil_image(img: Image.Image) -> str:
    # 1. Primary OCR: RapidOCR (ONNX pure Python, zero binary dependency)
    try:
        import numpy as np
        engine = _get_rapid_ocr_engine()
        if engine:
            processed = _preprocess_image_for_ocr(img)
            img_np = np.array(processed)
            result, _ = engine(img_np)
            if result:
                lines = [line[1] for line in result if line and len(line) >= 2]
                extracted = "\n".join(lines).strip()
                if extracted and len(extracted) > 10:
                    return extracted
    except Exception:
        pass

    # 2. Secondary OCR: Tesseract OCR (if binary is configured)
    try:
        import pytesseract
        tess_path = _find_tesseract_binary()
        if tess_path:
            pytesseract.pytesseract.tesseract_cmd = tess_path
            processed = _preprocess_image_for_ocr(img)
            text = pytesseract.image_to_string(processed, lang="eng")
            if text and len(text.strip()) > 10:
                return text.strip()
    except Exception:
        pass

    return ""


def is_ocr_available() -> bool:
    if _get_rapid_ocr_engine() is not None:
        return True
    if _find_tesseract_binary() is not None:
        return True
    return False


def _extract_image_report_text(path: Path) -> str:
    try:
        with Image.open(path) as img:
            ocr_text = _run_ocr_on_pil_image(img)
            if ocr_text:
                return ocr_text
    except Exception:
        pass
    return ""


def _extract_pdf_report_text(path: Path) -> str:
    page_texts = []
    # 1. PyMuPDF page rendering & text extraction
    try:
        import fitz
        doc = fitz.open(str(path))
        for page_num in range(len(doc)):
            page = doc[page_num]
            text = page.get_text()
            if text and len(text.strip()) > 30:
                page_texts.append(f"--- Page {page_num + 1} ---\n{text.strip()}")
            else:
                # Scanned image page -> render page to pixmap and run OCR
                pix = page.get_pixmap(dpi=300)
                img = Image.open(io.BytesIO(pix.tobytes("png")))
                ocr_text = _run_ocr_on_pil_image(img)
                if ocr_text:
                    page_texts.append(f"--- Page {page_num + 1} (OCR) ---\n{ocr_text.strip()}")
        if page_texts:
            return "\n\n".join(page_texts)
    except Exception:
        pass

    # 2. Fallback to pypdf text extraction
    try:
        from pypdf import PdfReader
        reader = PdfReader(str(path))
        for i, page in enumerate(reader.pages):
            text = page.extract_text()
            if text and len(text.strip()) > 10:
                page_texts.append(f"--- Page {i + 1} ---\n{text.strip()}")
        if page_texts:
            return "\n\n".join(page_texts)
    except Exception:
        pass

    return ""


def validate_extracted_text(text: str) -> bool:
    if not text or len(text.strip()) < 15:
        return False
    alnum_count = sum(c.isalnum() for c in text)
    return alnum_count >= 10


def extract_report_text(storage_path: str, file_type: str) -> str:
    normalized_path = Path(*storage_path.replace("\\", "/").split("/"))
    path = Path(__file__).resolve().parents[2] / normalized_path

    if not path.exists():
        return ""

    if file_type == "pdf":
        return _extract_pdf_report_text(path)

    if file_type in {"png", "jpg", "jpeg"}:
        return _extract_image_report_text(path)

    return ""


def extract_report_bytes(content: bytes, file_type: str) -> str:
    """Extract text from an uploaded report kept in Postgres instead of local disk."""
    if not content:
        return ""

    if file_type in {"png", "jpg", "jpeg"}:
        try:
            with Image.open(io.BytesIO(content)) as image:
                return _run_ocr_on_pil_image(image)
        except Exception:
            return ""

    if file_type != "pdf":
        return ""

    page_texts = []
    try:
        import fitz

        with fitz.open(stream=content, filetype="pdf") as doc:
            for page_num, page in enumerate(doc):
                text = page.get_text()
                if text and len(text.strip()) > 30:
                    page_texts.append(f"--- Page {page_num + 1} ---\n{text.strip()}")
                else:
                    try:
                        pixmap = page.get_pixmap(dpi=300)
                        with Image.open(io.BytesIO(pixmap.tobytes("png"))) as image:
                            ocr_text = _run_ocr_on_pil_image(image)
                        if ocr_text:
                            page_texts.append(f"--- Page {page_num + 1} (OCR) ---\n{ocr_text.strip()}")
                    except Exception:
                        pass
        if page_texts:
            return "\n\n".join(page_texts)
    except Exception:
        pass

    try:
        from pypdf import PdfReader

        for page_num, page in enumerate(PdfReader(io.BytesIO(content)).pages):
            text = page.extract_text()
            if text and len(text.strip()) > 10:
                page_texts.append(f"--- Page {page_num + 1} ---\n{text.strip()}")
    except Exception:
        return ""
    return "\n\n".join(page_texts)


def extract_document_text(document) -> str:
    content = getattr(document, "file_content", None)
    if content:
        return extract_report_bytes(content, document.file_type)
    return extract_report_text(document.storage_path, document.file_type)
