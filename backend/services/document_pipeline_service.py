import os
import json
import requests
from typing import Optional, Dict, Any
from dotenv import load_dotenv

from services.ocr.service import ocr_service
from services.ocr.base import OCRDocumentResult
from services.extraction.service import extraction_service
from services.extraction.base import StructuredMedicalResult
from services.medicine_service import medicine_service
from services.metrics_service import metrics_service
from services.timeline_service import timeline_service
from services.ai.service import ai_service
from database import get_connection

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


class DocumentPipelineService:
    """
    End-to-End Endpoints & Background Processing Orchestrator for Real Medical Documents.
    Coordinates OCR, Structured Medical Extraction, Medicine Auto-Registration,
    Health Metrics Ingestion, Timeline Updating, and Safe AI Explanation Layer.
    """

    def process_document_pipeline(
        self,
        report_id: str,
        member_id: Optional[str] = None,
        force_reprocess: bool = False
    ) -> Dict[str, Any]:
        """
        Executes complete automatic medical document pipeline with state machine transitions:
        uploaded -> queued -> ocr_processing -> ocr_completed -> extraction_processing
        -> extraction_completed -> (partially_completed / requires_review / completed / failed)
        """
        # 1. Fetch Report Metadata from Supabase first, fallback to SQLite
        report = None
        if SUPABASE_URL and SERVICE_ROLE_KEY and not any(h in SUPABASE_URL for h in ["localhost", "127.0.0.1", "0.0.0.0"]):
            try:
                headers = {
                    "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
                    "apikey": SERVICE_ROLE_KEY
                }
                res = requests.get(f"{SUPABASE_URL}/rest/v1/health_reports?id=eq.{report_id}", headers=headers, timeout=(4, 8))
                if res.status_code == 200 and res.json():
                    report = res.json()[0]
            except Exception as e:
                print(f"Notice: Supabase report fetch fallback to SQLite: {e}")

        if not report:
            conn = get_connection()
            try:
                cursor = conn.cursor()
                cursor.execute("SELECT * FROM health_reports WHERE id = ?", (report_id,))
                row = cursor.fetchone()
                if row:
                    report = dict(row)
            finally:
                conn.close()

        if not report:
            return {
                "success": False,
                "report_id": report_id,
                "status": "failed",
                "error": f"Health report {report_id} not found"
            }

        file_key = report.get("file_url")
        if not member_id:
            member_id = report.get("member_id")

        if not file_key:
            self._update_report_status(report_id, "failed")
            return {
                "success": False,
                "report_id": report_id,
                "status": "failed",
                "error": "Report has no associated storage file key"
            }

        # Step 1: Update status to 'ocr_processing'
        self._update_report_status(report_id, "ocr_processing")

        # Step 2: OCR Stage (Idempotent check)
        raw_text = report.get("raw_text")
        ocr_result = None

        if raw_text and not force_reprocess:
            try:
                ocr_dict = json.loads(raw_text) if isinstance(raw_text, str) else raw_text
                if isinstance(ocr_dict, dict) and ocr_dict.get("pages"):
                    ocr_result = OCRDocumentResult(**ocr_dict)
            except Exception:
                ocr_result = None

        if not ocr_result:
            ocr_result = ocr_service.process_report_ocr(report_id, file_key)

        if not ocr_result or ocr_result.processing_status == "failed" or len(ocr_result.pages) == 0:
            self._update_report_status(report_id, "failed")
            return {
                "success": False,
                "report_id": report_id,
                "status": "failed",
                "error": ocr_result.error_summary if ocr_result else "OCR processing failed"
            }

        self._update_report_status(report_id, "ocr_completed")

        # Step 3: Structured Medical Extraction Stage
        self._update_report_status(report_id, "extraction_processing")
        extracted_data = extraction_service.extract_report_data(report_id, ocr_result)

        # Step 4: Medicine Auto-Registration Integration (Idempotent)
        if member_id and extracted_data.medicines:
            for med in extracted_data.medicines:
                try:
                    medicine_service.create_extracted_medicine(
                        member_id=member_id,
                        report_id=report_id,
                        ext=med.model_dump()
                    )
                except Exception as med_err:
                    print(f"Warning: Failed to auto-register extracted medicine {med.medicine_name}: {med_err}")

        # Step 5: Safe AI Explanation Layer Generation
        ai_generated = False
        try:
            ai_service.generate_report_explanation(report_id, extracted_data, language="en")
            ai_generated = True
        except Exception as ai_err:
            print(f"Warning: AI Explanation generation skipped or failed: {ai_err}")

        # Step 6: Determine Final State Machine Status
        has_page_failure = any(p.status == "failed" for p in ocr_result.pages)
        has_uncertainty = len(extracted_data.uncertain_items) > 0 or extracted_data.requires_review

        if has_page_failure and (extracted_data.tests or extracted_data.vitals or extracted_data.medicines):
            final_status = "partially_completed"
        elif has_uncertainty or has_page_failure:
            final_status = "requires_review"
        else:
            final_status = "completed"

        self._update_report_status(report_id, final_status)

        return {
            "success": True,
            "report_id": report_id,
            "status": final_status,
            "total_pages": ocr_result.total_pages,
            "detected_language": ocr_result.detected_language,
            "extracted_tests_count": len(extracted_data.tests),
            "extracted_medicines_count": len(extracted_data.medicines),
            "uncertain_items_count": len(extracted_data.uncertain_items),
            "ai_explanation_generated": ai_generated
        }

    def _update_report_status(self, report_id: str, status: str):
        # 1. Update SQLite directly (0ms, zero network deadlock)
        try:
            conn = get_connection()
            try:
                cursor = conn.cursor()
                cursor.execute("UPDATE health_reports SET processing_status = ? WHERE id = ?", (status, report_id))
                conn.commit()
            finally:
                conn.close()
        except Exception as db_err:
            print(f"Warning: Failed updating report status in SQLite: {db_err}")

        # 2. Remote Supabase update if configured
        if SUPABASE_URL and not any(h in SUPABASE_URL for h in ["localhost", "127.0.0.1", "0.0.0.0"]):
            headers = {
                "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
                "apikey": SERVICE_ROLE_KEY,
                "Content-Type": "application/json"
            }
            try:
                requests.patch(
                    f"{SUPABASE_URL}/rest/v1/health_reports?id=eq.{report_id}",
                    headers=headers,
                    json={"processing_status": status},
                    timeout=(5, 10)
                )
            except Exception as e:
                print(f"Warning: Remote status update error: {e}")


document_pipeline_service = DocumentPipelineService()
