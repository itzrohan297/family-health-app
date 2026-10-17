from services.ocr.base import BaseOCRProvider, OCRDocumentResult, OCRPageResult
from services.ocr.pymupdf_provider import PyMuPDFOCRProvider
from services.ocr.service import ocr_service, OCRService

__all__ = [
    "BaseOCRProvider",
    "OCRDocumentResult",
    "OCRPageResult",
    "PyMuPDFOCRProvider",
    "ocr_service",
    "OCRService",
]
