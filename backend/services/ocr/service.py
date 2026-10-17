import os
import requests
import json
from datetime import datetime, timezone
from typing import Optional
from dotenv import load_dotenv

from services.ocr.base import BaseOCRProvider, OCRDocumentResult
from services.ocr.pymupdf_provider import PyMuPDFOCRProvider

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


class OCRService:
    def __init__(self, provider: Optional[BaseOCRProvider] = None):
        self.provider = provider or PyMuPDFOCRProvider()
        self.data_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data")
        self.storage_root = os.path.join(self.data_dir, "storage")

    def process_report_ocr(self, report_id: str, file_key: str) -> OCRDocumentResult:
        """
        1. Downloads private file from local storage or Supabase storage using service role key.
        2. Executes multi-page OCR using the configured provider (PP-OCR ONNX / PyMuPDF).
        3. Persists page-level OCR data and updates report status in Supabase.
        """
        # Step 1: Download private file from Storage
        file_bytes = self._download_private_file(file_key)
        if not file_bytes:
            err_result = OCRDocumentResult(
                document_id=report_id,
                total_pages=0,
                detected_language="unknown",
                pages=[],
                processing_status="failed",
                error_summary=f"Failed to download file from storage key: {file_key}"
            )
            return err_result

        filename = file_key.split('/')[-1]

        # Step 2: Run OCR across all pages
        result = self.provider.process_document(file_bytes, filename)
        result.document_id = report_id

        # Step 3: Persist page results to Supabase (medical_document_pages & health_reports)
        self._persist_ocr_results(report_id, result)

        return result

    def _download_private_file(self, file_key: str) -> Optional[bytes]:
        # 1. Check local storage directly for instant, zero-deadlock resolution
        local_path = os.path.join(self.storage_root, "family-health-files", file_key)
        if os.path.exists(local_path):
            try:
                with open(local_path, "rb") as f:
                    return f.read()
            except Exception as e:
                print(f"Warning: Failed reading local file {local_path}: {e}")

        # 2. If not found locally, fetch via HTTP with bounded timeout
        supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
        service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or SERVICE_ROLE_KEY

        url = f"{supabase_url}/storage/v1/object/family-health-files/{file_key}"
        headers = {
            "Authorization": f"Bearer {service_key}",
            "apikey": service_key
        }
        try:
            res = requests.get(url, headers=headers, timeout=(5, 15))
            if res.status_code == 200:
                return res.content
        except Exception as e:
            print(f"Warning: Remote storage download exception: {e}")
        return None

    def _persist_ocr_results(self, report_id: str, result: OCRDocumentResult):
        json_payload = result.model_dump()

        # 1. Direct local SQLite update (0ms, zero network deadlock)
        try:
            from database import get_connection
            conn = get_connection()
            try:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    UPDATE health_reports
                    SET raw_text = ?,
                        ocr_status = ?,
                        processing_status = 'ocr_completed'
                    WHERE id = ?
                    """,
                    (json.dumps(json_payload), result.processing_status, report_id)
                )
                conn.commit()
            finally:
                conn.close()
        except Exception as db_err:
            print(f"Warning: Failed to persist OCR result to SQLite: {db_err}")

        # 2. Remote Supabase sync if configured (not localhost)
        supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
        if supabase_url and not any(h in supabase_url for h in ["localhost", "127.0.0.1", "0.0.0.0"]):
            service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or SERVICE_ROLE_KEY
            headers = {
                "Authorization": f"Bearer {service_key}",
                "apikey": service_key,
                "Content-Type": "application/json",
            }
            try:
                requests.patch(
                    f"{supabase_url}/rest/v1/health_reports?id=eq.{report_id}",
                    headers=headers,
                    json={"raw_text": json.dumps(json_payload), "ocr_status": result.processing_status},
                    timeout=(5, 10)
                )
            except Exception as e:
                print(f"Warning: Remote OCR sync exception: {e}")


ocr_service = OCRService()
