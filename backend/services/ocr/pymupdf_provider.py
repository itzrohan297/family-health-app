import time
import io
import fitz  # PyMuPDF
from PIL import Image

try:
    from langdetect import detect
    HAS_LANGDETECT = True
except ImportError:
    HAS_LANGDETECT = False

try:
    from rapidocr_onnxruntime import RapidOCR
    _RAPID_OCR_ENGINE = RapidOCR()
    HAS_RAPID_OCR = True
except Exception as _ocr_init_err:
    print(f"Warning: RapidOCR ONNX engine initialization failed: {_ocr_init_err}")
    _RAPID_OCR_ENGINE = None
    HAS_RAPID_OCR = False

from services.ocr.base import BaseOCRProvider, OCRDocumentResult, OCRPageResult

SUPPORTED_LANG_MAP = {
    'en': 'en',
    'hi': 'hi',
    'gu': 'gu',
    'ta': 'ta',
    'te': 'te',
    'ml': 'ml',
    'kn': 'kn'
}


def detect_document_language(text: str) -> str:
    """
    Detects document language using langdetect.
    Returns ISO 639-1 code if supported, else 'unknown'.
    """
    if not text or len(text.strip()) < 10 or not HAS_LANGDETECT:
        return "unknown"
    try:
        detected = detect(text[:1000])
        return SUPPORTED_LANG_MAP.get(detected, "unknown")
    except Exception:
        return "unknown"


def run_rapid_ocr_on_bytes(image_bytes: bytes) -> tuple[str, float]:
    """
    Executes RapidOCR (PP-OCR ONNX model) on raw image bytes.
    Returns (raw_text, average_confidence).
    """
    if not HAS_RAPID_OCR or not _RAPID_OCR_ENGINE:
        return "", 0.0

    try:
        results, _ = _RAPID_OCR_ENGINE(image_bytes)
        if not results:
            return "", 0.0

        lines = []
        conf_scores = []

        for item in results:
            if len(item) >= 3:
                text_str = str(item[1]).strip()
                conf_val = float(item[2])
                if text_str:
                    lines.append(text_str)
                    conf_scores.append(conf_val)

        raw_text = "\n".join(lines)
        avg_conf = round(sum(conf_scores) / len(conf_scores), 2) if conf_scores else 0.90
        return raw_text, avg_conf

    except Exception as err:
        print(f"RapidOCR execution error: {err}")
        return "", 0.0


class PyMuPDFOCRProvider(BaseOCRProvider):
    """
    Self-Hosted Multi-Page OCR Engine Provider:
    - PyMuPDF (fitz) for PDF multi-page document rendering & page text extraction
    - RapidOCR (PP-OCR ONNX engine) for CPU-accelerated OCR text recognition
    """

    def process_document(self, file_bytes: bytes, filename: str) -> OCRDocumentResult:
        ext = filename.split('.')[-1].lower() if '.' in filename else ''

        if ext in ['jpg', 'jpeg', 'png']:
            return self._process_image(file_bytes, filename)
        else:
            return self._process_pdf(file_bytes, filename)

    def _process_image(self, file_bytes: bytes, filename: str) -> OCRDocumentResult:
        start_time = time.time()
        page_results = []

        try:
            raw_text, confidence = run_rapid_ocr_on_bytes(file_bytes)

            # Fallback PyMuPDF image text read if RapidOCR yielded empty string
            if not raw_text.strip():
                try:
                    doc = fitz.open(stream=file_bytes, filetype="image")
                    page = doc.load_page(0)
                    raw_text = page.get_text("text").strip()
                    confidence = 0.85
                except Exception:
                    raw_text = ""

            lang = detect_document_language(raw_text)
            status = "completed" if raw_text.strip() else "failed"
            if confidence < 0.50 and status == "completed":
                status = "low_confidence"

            proc_time = round((time.time() - start_time) * 1000, 2)
            page_results.append(OCRPageResult(
                page_number=1,
                raw_text=raw_text,
                confidence=confidence if raw_text else 0.0,
                detected_language=lang,
                status=status,
                error=None if raw_text else "No text extracted from image",
                processing_time_ms=proc_time
            ))

            overall_status = "completed" if any(p.status in ["completed", "low_confidence"] for p in page_results) else "failed"
            return OCRDocumentResult(
                total_pages=1,
                detected_language=lang,
                pages=page_results,
                processing_status=overall_status
            )

        except Exception as e:
            return OCRDocumentResult(
                total_pages=1,
                detected_language="unknown",
                pages=[OCRPageResult(
                    page_number=1,
                    raw_text="",
                    confidence=0.0,
                    detected_language="unknown",
                    status="failed",
                    error=str(e),
                    processing_time_ms=round((time.time() - start_time) * 1000, 2)
                )],
                processing_status="failed",
                error_summary=str(e)
            )

    def _process_pdf(self, file_bytes: bytes, filename: str) -> OCRDocumentResult:
        page_results = []
        overall_languages = []

        try:
            doc = fitz.open(stream=file_bytes, filetype="pdf")
            total_pages = doc.page_count

            if total_pages == 0:
                return OCRDocumentResult(
                    total_pages=0,
                    detected_language="unknown",
                    pages=[],
                    processing_status="failed",
                    error_summary="PDF file contains 0 pages"
                )

            failed_pages = 0

            for page_idx in range(total_pages):
                page_start = time.time()
                page_num = page_idx + 1

                try:
                    page = doc.load_page(page_idx)

                    # 1. First attempt native text extraction
                    raw_text = page.get_text("text").strip()
                    confidence = 0.95

                    # 2. If native text is empty or sparse, render page pixmap and run PP-OCR (RapidOCR)
                    if not raw_text or len(raw_text) < 20:
                        pix = page.get_pixmap(dpi=150)
                        pix_bytes = pix.tobytes("png")
                        ocr_text, ocr_conf = run_rapid_ocr_on_bytes(pix_bytes)

                        if ocr_text.strip():
                            raw_text = ocr_text
                            confidence = ocr_conf

                    lang = detect_document_language(raw_text)
                    if lang != "unknown":
                        overall_languages.append(lang)

                    status = "completed"
                    err_msg = None

                    if not raw_text:
                        status = "failed"
                        err_msg = f"Failed to extract text from page {page_num}"
                        failed_pages += 1
                    elif confidence < 0.50:
                        status = "low_confidence"

                    proc_time = round((time.time() - page_start) * 1000, 2)

                    page_results.append(OCRPageResult(
                        page_number=page_num,
                        raw_text=raw_text,
                        confidence=confidence if raw_text else 0.0,
                        detected_language=lang,
                        status=status,
                        error=err_msg,
                        processing_time_ms=proc_time
                    ))

                except Exception as page_err:
                    failed_pages += 1
                    proc_time = round((time.time() - page_start) * 1000, 2)
                    page_results.append(OCRPageResult(
                        page_number=page_num,
                        raw_text="",
                        confidence=0.0,
                        detected_language="unknown",
                        status="failed",
                        error=str(page_err),
                        processing_time_ms=proc_time
                    ))

            # Determine dominant language
            dominant_lang = max(set(overall_languages), key=overall_languages.count) if overall_languages else "unknown"

            if failed_pages == 0:
                processing_status = "completed"
            elif failed_pages < total_pages:
                processing_status = "partially_completed"
            else:
                processing_status = "failed"

            return OCRDocumentResult(
                total_pages=total_pages,
                detected_language=dominant_lang,
                pages=page_results,
                processing_status=processing_status,
                error_summary=f"{failed_pages} out of {total_pages} pages failed" if failed_pages > 0 else None
            )

        except Exception as e:
            return OCRDocumentResult(
                total_pages=0,
                detected_language="unknown",
                pages=[],
                processing_status="failed",
                error_summary=str(e)
            )
