from abc import ABC, abstractmethod
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class OCRPageResult(BaseModel):
    page_number: int
    raw_text: str
    confidence: float = 1.0
    detected_language: str = "unknown"
    status: str = "completed"  # completed, low_confidence, failed
    error: Optional[str] = None
    processing_time_ms: float = 0.0


class OCRDocumentResult(BaseModel):
    document_id: Optional[str] = None
    total_pages: int
    detected_language: str = "unknown"
    pages: List[OCRPageResult]
    processing_status: str = "completed"  # completed, partially_completed, failed
    error_summary: Optional[str] = None


class BaseOCRProvider(ABC):
    """
    Abstract Base Class for OCR Engine Providers.
    Allows easy swapping between PyMuPDF, PaddleOCR, EasyOCR, Tesseract, etc.
    """

    @abstractmethod
    def process_document(self, file_bytes: bytes, filename: str) -> OCRDocumentResult:
        """
        Processes a document (PDF or image) and returns page-by-page OCR results.
        """
        pass
