import os
import requests
import json
from typing import Optional
from dotenv import load_dotenv

from services.ocr.base import OCRDocumentResult
from services.extraction.base import BaseExtractionProvider, StructuredMedicalResult
from services.extraction.regex_provider import RegexMedicalExtractionProvider

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


class MedicalExtractionService:
    def __init__(self, provider: Optional[BaseExtractionProvider] = None):
        self.provider = provider or RegexMedicalExtractionProvider()

    def extract_report_data(self, report_id: str, ocr_result: OCRDocumentResult) -> StructuredMedicalResult:
        """
        1. Executes structured medical data extraction on multi-page OCR document result.
        2. Preserves raw OCR data and persists structured extraction payload to Supabase.
        """
        ocr_result.document_id = report_id
        
        # 1. Update status to 'processing'
        self._update_report_extraction_status(report_id, "processing")

        # 2. Run structured extraction
        extracted_result = self.provider.extract_medical_data(ocr_result)
        extracted_result.document_id = report_id

        # 3. Persist structured extraction to Supabase without replacing raw OCR
        self._persist_extraction_result(report_id, extracted_result)

        return extracted_result

    def _update_report_extraction_status(self, report_id: str, status: str):
        try:
            from database import get_connection
            conn = get_connection()
            try:
                cursor = conn.cursor()
                cursor.execute("UPDATE health_reports SET processing_status = ? WHERE id = ?", (status, report_id))
                conn.commit()
            finally:
                conn.close()
        except Exception as db_err:
            print(f"Warning: Failed to update extraction status in SQLite: {db_err}")

    def _persist_extraction_result(self, report_id: str, result: StructuredMedicalResult):
        json_payload = result.model_dump()
        report_date = None
        if result.patient_info.document_date:
            raw_d = result.patient_info.document_date.strip()
            if len(raw_d) == 10 and raw_d[4] == '-' and raw_d[7] == '-':
                report_date = raw_d
            elif len(raw_d) == 10 and raw_d[2] == '-' and raw_d[5] == '-':
                parts = raw_d.split('-')
                report_date = f"{parts[2]}-{parts[1]}-{parts[0]}"

        # 1. Direct local SQLite update (instant & deadlock-free)
        try:
            from database import get_connection
            conn = get_connection()
            try:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    UPDATE health_reports
                    SET ai_summary = ?,
                        processing_status = ?,
                        doctor_name = coalesce(?, doctor_name),
                        hospital_name = coalesce(?, hospital_name),
                        report_date = coalesce(?, report_date)
                    WHERE id = ?
                    """,
                    (
                        json.dumps(json_payload),
                        result.extraction_status,
                        result.patient_info.doctor_name,
                        result.patient_info.hospital_name,
                        report_date,
                        report_id
                    )
                )
                conn.commit()
            finally:
                conn.close()
        except Exception as db_err:
            print(f"Warning: Failed to persist extraction to SQLite: {db_err}")

        # 2. If remote Supabase is configured (not localhost), sync to remote with bounded timeout
        if SUPABASE_URL and not any(h in SUPABASE_URL for h in ["localhost", "127.0.0.1", "0.0.0.0"]):
            headers = {
                "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
                "apikey": SERVICE_ROLE_KEY,
                "Content-Type": "application/json"
            }
            update_body = {
                "ai_summary": json.dumps(json_payload),
                "processing_status": result.extraction_status,
                "doctor_name": result.patient_info.doctor_name,
                "hospital_name": result.patient_info.hospital_name,
            }
            if report_date:
                update_body["report_date"] = report_date
            update_body = {k: v for k, v in update_body.items() if v is not None}
            try:
                requests.patch(
                    f"{SUPABASE_URL}/rest/v1/health_reports?id=eq.{report_id}",
                    headers=headers,
                    json=update_body,
                    timeout=(5, 10)
                )
            except Exception as e:
                print(f"Warning: Remote Supabase sync error: {e}")


extraction_service = MedicalExtractionService()
