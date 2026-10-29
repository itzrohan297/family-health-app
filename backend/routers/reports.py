import os
import json
import requests
from typing import Optional, Dict, Any
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Query, Depends, Header, BackgroundTasks
from pydantic import BaseModel
from dotenv import load_dotenv

from services.storage_service import storage_service
from services.ocr.service import ocr_service
from services.ocr.base import OCRDocumentResult
from services.extraction.service import extraction_service
from services.extraction.base import StructuredMedicalResult
from services.ai.service import ai_service
from services.document_pipeline_service import document_pipeline_service

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

router = APIRouter(
    prefix="/api/reports",
    tags=["Reports"]
)


def make_supabase_request(method: str, url: str, **kwargs):
    if "timeout" not in kwargs:
        kwargs["timeout"] = (5, 10)
    session = requests.Session()
    adapter = requests.adapters.HTTPAdapter(max_retries=1)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    return session.request(method, url, **kwargs)


def get_current_user(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    """
    Validates user authentication JWT header from frontend.
    Returns user payload or raises HTTP 401.
    Uses local token decode first to avoid self-call network deadlocks.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = authorization.split(" ")[1]

    # 1. Fast local verification
    try:
        from routers.rest import decode_jwt, USER_SESSIONS
        payload = decode_jwt(token)
        if payload and "sub" in payload:
            return {"id": payload["sub"], "email": payload.get("email")}
        if token in USER_SESSIONS:
            user_sess = USER_SESSIONS[token]
            return {"id": user_sess.get("id"), "email": user_sess.get("email")}
    except Exception:
        pass

    # 2. Fallback to remote Supabase verification with strict timeout
    supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
    if supabase_url and not any(h in supabase_url for h in ["localhost", "127.0.0.1", "0.0.0.0"]):
        anon_key = os.getenv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") or os.getenv("SUPABASE_ANON_KEY") or SERVICE_ROLE_KEY
        headers = {
            "Authorization": f"Bearer {token}",
            "apikey": anon_key
        }
        user_res = make_supabase_request("get", f"{supabase_url}/auth/v1/user", headers=headers, timeout=(3, 5))
        if user_res.status_code == 200 and user_res.json():
            return user_res.json()

    raise HTTPException(status_code=401, detail="Invalid auth token or expired session")


def verify_report_ownership(user_id: str, report_id: str) -> Dict[str, Any]:
    """
    Strict RLS & Authorization: Ensures current user owns the health report via family_members.
    Access chain: auth.uid() -> family_members.user_id -> health_reports.member_id -> report_id
    Checks Supabase PostgreSQL first if configured, falling back to local SQLite.
    """
    supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or SERVICE_ROLE_KEY

    # 1. Try Supabase PostgreSQL first
    if supabase_url and service_key:
        try:
            headers = {
                "Authorization": f"Bearer {service_key}",
                "apikey": service_key
            }
            res = make_supabase_request("get", f"{supabase_url}/rest/v1/health_reports?id=eq.{report_id}", headers=headers, timeout=(3, 5))
            if res.status_code == 200 and res.json():
                report = res.json()[0]
                member_id = report.get("member_id")
                # Verify member ownership
                fm_res = make_supabase_request("get", f"{supabase_url}/rest/v1/family_members?id=eq.{member_id}&user_id=eq.{user_id}", headers=headers, timeout=(3, 5))
                if fm_res.status_code == 200 and fm_res.json():
                    return report
                else:
                    raise HTTPException(status_code=403, detail="Forbidden: You do not own this medical report")
        except HTTPException:
            raise
        except Exception as e:
            # Fall back to SQLite if network request to Supabase timed out or errored
            pass

    # 2. Fallback to local SQLite
    from database import get_connection
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM health_reports WHERE id = ?", (report_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail=f"Health report {report_id} not found")

        report = dict(row)
        member_id = report.get("member_id")

        cursor.execute("SELECT id FROM family_members WHERE id = ? AND user_id = ?", (member_id, user_id))
        fm_row = cursor.fetchone()
        if not fm_row:
            raise HTTPException(status_code=403, detail="Forbidden: You do not own this medical report")

        return report
    finally:
        conn.close()


@router.post("/upload")
async def upload_report(
    file: UploadFile = File(...),
    member_id: str = Form("test-member")
):
    try:
        file_bytes = await file.read()

        if not file_bytes:
            raise HTTPException(
                status_code=400,
                detail="File is empty"
            )

        file_key = storage_service.upload_file(
            file_bytes=file_bytes,
            original_filename=file.filename,
            member_id=member_id
        )

        return {
            "success": True,
            "file_url": file_key
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@router.post("/{report_id}/process-pipeline")
@router.post("/{report_id}/pipeline")
async def process_report_pipeline(
    report_id: str,
    background_tasks: BackgroundTasks,
    force_reprocess: bool = Query(False),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Triggers complete automatic end-to-end medical document processing pipeline.
    Validates report ownership, runs state machine (upload -> OCR -> extraction -> medicines -> metrics -> timeline -> AI explanation),
    and updates final processing status.
    """
    user_id = user.get("id")
    report = verify_report_ownership(user_id, report_id)
    member_id = report.get("member_id")

    res = document_pipeline_service.process_document_pipeline(
        report_id=report_id,
        member_id=member_id,
        force_reprocess=force_reprocess
    )
    return res


@router.post("/{report_id}/ocr")
@router.post("/{report_id}/process-ocr")
async def process_report_ocr(
    report_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Triggers multi-page OCR for a health report.
    Validates report ownership, processes all pages, and saves structured page results.
    """
    user_id = user.get("id")
    report = verify_report_ownership(user_id, report_id)

    file_key = report.get("file_url")
    if not file_key:
        raise HTTPException(status_code=400, detail="Report has no associated file")

    ocr_result = ocr_service.process_report_ocr(report_id, file_key)

    return {
        "success": True,
        "document_id": report_id,
        "processing_status": ocr_result.processing_status,
        "total_pages": ocr_result.total_pages,
        "detected_language": ocr_result.detected_language,
        "pages": [p.model_dump() for p in ocr_result.pages]
    }


@router.get("/{report_id}/ocr")
async def get_report_ocr(
    report_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Retrieves stored OCR document and page results for a health report.
    Enforces strict user ownership verification.
    """
    user_id = user.get("id")
    report = verify_report_ownership(user_id, report_id)

    raw_text = report.get("raw_text")

    if raw_text:
        try:
            return json.loads(raw_text)
        except Exception:
            pass

    return {
        "document_id": report_id,
        "total_pages": report.get("page_count", 0),
        "detected_language": report.get("detected_language", "unknown"),
        "pages": [],
        "processing_status": report.get("ocr_status") or report.get("processing_status", "uploaded")
    }


@router.get("/{report_id}/pages")
async def get_report_ocr_pages(
    report_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Retrieves individual medical_document_pages rows for a report.
    Protected by strict RLS ownership check.
    """
    user_id = user.get("id")
    report = verify_report_ownership(user_id, report_id)

    supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or SERVICE_ROLE_KEY

    headers = {
        "Authorization": f"Bearer {service_key}",
        "apikey": service_key
    }

    res = requests.get(f"{supabase_url}/rest/v1/medical_document_pages?report_id=eq.{report_id}&order=page_number.asc", headers=headers)
    if res.status_code == 200 and isinstance(res.json(), list) and len(res.json()) > 0:
        return {
            "success": True,
            "report_id": report_id,
            "pages": res.json()
        }

    raw_text = report.get("raw_text")
    if raw_text:
        try:
            if isinstance(raw_text, dict):
                doc_dict = raw_text
            elif isinstance(raw_text, str):
                doc_dict = json.loads(raw_text)
                if isinstance(doc_dict, str):
                    doc_dict = json.loads(doc_dict)
            else:
                doc_dict = {}

            if isinstance(doc_dict, dict) and "pages" in doc_dict:
                return {
                    "success": True,
                    "report_id": report_id,
                    "pages": doc_dict["pages"]
                }
        except Exception as err:
            print(f"Debug: raw_text JSON decode error: {err}")

    return {
        "success": True,
        "report_id": report_id,
        "pages": []
    }


@router.post("/{report_id}/extract")
async def extract_report_data(
    report_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Triggers structured medical data extraction from existing OCR raw text.
    Maintains 100% page source traceability and uncertainty tracking.
    """
    user_id = user.get("id")
    report = verify_report_ownership(user_id, report_id)

    file_key = report.get("file_url")
    raw_text = report.get("raw_text")

    ocr_result = None
    if raw_text:
        try:
            ocr_dict = json.loads(raw_text)
            ocr_result = OCRDocumentResult(**ocr_dict)
        except Exception:
            ocr_result = None

    if not ocr_result and file_key:
        ocr_result = ocr_service.process_report_ocr(report_id, file_key)

    if not ocr_result:
        raise HTTPException(status_code=400, detail="Unable to perform structured extraction without OCR text")

    extracted_data = extraction_service.extract_report_data(report_id, ocr_result)

    try:
        from services.medicine_service import medicine_service
        member_id = report.get("member_id")
        if member_id and extracted_data.medicines:
            for med in extracted_data.medicines:
                medicine_service.create_extracted_medicine(
                    member_id=member_id,
                    report_id=report_id,
                    ext=med.model_dump()
                )
    except Exception as e:
        print(f"Warning: Failed to auto-register extracted medicines: {e}")

    return {
        "success": True,
        "document_id": report_id,
        "extraction_status": extracted_data.extraction_status,
        "data": extracted_data.model_dump()
    }


@router.get("/{report_id}/extract")
@router.get("/{report_id}/extracted")
async def get_extracted_report_data(
    report_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Retrieves stored structured medical extraction payload for a health report.
    """
    user_id = user.get("id")
    report = verify_report_ownership(user_id, report_id)

    ai_summary = report.get("ai_summary")

    if ai_summary:
        try:
            return json.loads(ai_summary)
        except Exception:
            pass

    return {
        "document_id": report_id,
        "extraction_status": report.get("processing_status", "uploaded"),
        "patient_info": {},
        "tests": [],
        "medicines": [],
        "vitals": [],
        "findings": [],
        "uncertain_items": []
    }


@router.post("/{report_id}/explain")
async def explain_report_data(
    report_id: str,
    lang: str = Query("en"),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Generates safe, structured plain-language medical explanations based ONLY on extracted structured document data.
    Enforces strict safety rules: NO diagnosis, NO drug recommendations, 100% source traceability.
    """
    user_id = user.get("id")
    report = verify_report_ownership(user_id, report_id)

    file_key = report.get("file_url")
    ai_summary = report.get("ai_summary")

    structured_doc = None
    if ai_summary:
        try:
            summary_dict = json.loads(ai_summary)
            summary_dict.pop("ai_explanation", None)
            structured_doc = StructuredMedicalResult(**summary_dict)
        except Exception:
            structured_doc = None

    if not structured_doc:
        raw_text = report.get("raw_text")
        ocr_result = None
        if raw_text:
            try:
                ocr_dict = json.loads(raw_text)
                ocr_result = OCRDocumentResult(**ocr_dict)
            except Exception:
                ocr_result = None

        if not ocr_result and file_key:
            ocr_result = ocr_service.process_report_ocr(report_id, file_key)

        if ocr_result:
            structured_doc = extraction_service.extract_report_data(report_id, ocr_result)

    if not structured_doc:
        raise HTTPException(status_code=400, detail="Unable to generate AI explanation without structured document data")

    ai_explanation = ai_service.generate_report_explanation(report_id, structured_doc, language=lang)

    return {
        "success": True,
        "document_id": report_id,
        "language": lang,
        "explanation": ai_explanation.model_dump()
    }


class CompareReportsRequest(BaseModel):
    report_id_1: str
    report_id_2: str
    language: str = "en"


@router.post("/compare")
async def compare_two_reports(
    payload: CompareReportsRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Compares two medical reports belonging to the SAME family member.
    Verifies ownership for both reports and calculates factual test changes.
    """
    user_id = user.get("id")
    r1 = verify_report_ownership(user_id, payload.report_id_1)
    r2 = verify_report_ownership(user_id, payload.report_id_2)

    if r1.get("member_id") != r2.get("member_id"):
        raise HTTPException(
            status_code=400,
            detail="Reports must belong to the same family member for comparison"
        )

    summary_1 = r1.get("ai_summary")
    summary_2 = r2.get("ai_summary")

    r1_parsed = {"id": payload.report_id_1, "report_type": r1.get("report_type"), "created_at": r1.get("created_at"), "tests": []}
    r2_parsed = {"id": payload.report_id_2, "report_type": r2.get("report_type"), "created_at": r2.get("created_at"), "tests": []}

    if summary_1:
        try:
            s1_dict = json.loads(summary_1) if isinstance(summary_1, str) else summary_1
            r1_parsed["tests"] = s1_dict.get("tests", [])
        except Exception:
            pass

    if summary_2:
        try:
            s2_dict = json.loads(summary_2) if isinstance(summary_2, str) else summary_2
            r2_parsed["tests"] = s2_dict.get("tests", [])
        except Exception:
            pass

    comparison = ai_service.compare_reports(
        report_1_data=r1_parsed,
        report_2_data=r2_parsed,
        language=payload.language
    )

    return {
        "success": True,
        "member_id": r1.get("member_id"),
        "comparison": comparison
    }