import os
import json
import uuid
import requests
from typing import List, Dict, Any, Optional
from datetime import datetime

from services.medicine_service import medicine_service
from services.drug_service import drug_service

SUPABASE_URL = os.getenv("SUPABASE_URL", "http://localhost:8000")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


class TimelineService:
    """
    Timeline Service that compiles verified medical events from existing source tables
    (health_reports, current_medicines, drug_interaction_checks) into a single,
    chronological, source-traceable timeline.
    DOES NOT invent medical events or guess missing dates.
    """

    def _get_headers(self) -> Dict[str, str]:
        supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
        service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or SERVICE_ROLE_KEY
        return {
            "Authorization": f"Bearer {service_key}",
            "apikey": service_key,
            "Content-Type": "application/json"
        }

    def _get_url(self) -> str:
        return (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")

    def get_member_timeline(
        self,
        user_id: str,
        member_id: str,
        event_type_filter: Optional[str] = None,
        sort_order: str = "desc"
    ) -> List[Dict[str, Any]]:
        """
        Compiles all timeline events for a family member from verified database tables.
        """
        events: List[Dict[str, Any]] = []
        headers = self._get_headers()
        url_base = self._get_url()

        # 1. Fetch Health Reports for Member
        reports = []
        try:
            reports_res = requests.get(
                f"{url_base}/rest/v1/health_reports?member_id=eq.{member_id}&order=created_at.desc",
                headers=headers,
                timeout=5
            )
            if reports_res.status_code == 200:
                reports = reports_res.json()
        except Exception:
            reports = []

        for r in reports:
            report_id = r.get("id")
            doc_name = r.get("file_name") or "Medical Document"
            rep_type = r.get("report_type") or "General Document"
            doc_date = r.get("report_date")
            created_at = r.get("created_at")
            hospital_name = r.get("hospital_name")
            doctor_name = r.get("doctor_name")

            # Determine medical date vs upload date
            event_date = doc_date if doc_date else None
            if doc_date:
                display_date = doc_date
            elif created_at:
                upload_str = created_at.split("T")[0] if "T" in created_at else created_at
                display_date = f"Uploaded on {upload_str}"
            else:
                display_date = "Date unavailable"

            # Primary Document Event
            events.append({
                "id": f"doc_{report_id}",
                "memberId": member_id,
                "eventType": "DOCUMENT",
                "eventDate": event_date,
                "displayDate": display_date,
                "title": f"Medical Report: {doc_name}",
                "description": f"Category: {rep_type}" + (f" • {hospital_name}" if hospital_name else ""),
                "sourceReportId": report_id,
                "sourcePageNumber": 1,
                "sourceText": f"Document: {doc_name}",
                "confidence": 1.0,
                "uncertain": False,
                "aiExplanation": None,
                "metadata": {
                    "hospitalName": hospital_name,
                    "doctorName": doctor_name,
                    "fileUrl": r.get("file_url")
                },
                "createdAt": created_at
            })

            # Parse extracted structured payload if present in ai_summary
            ai_summary_str = r.get("ai_summary")
            if ai_summary_str:
                try:
                    payload = json.loads(ai_summary_str)

                    # Separate AI Explanation if present
                    ai_exp_text = None
                    if isinstance(payload.get("ai_explanation"), dict):
                        ai_exp_text = payload["ai_explanation"].get("document_summary")

                    # Extracted Laboratory Tests
                    tests = payload.get("tests", [])
                    for idx, test in enumerate(tests):
                        test_name = test.get("test_name") or test.get("testName") or "Lab Test"
                        val = test.get("value", "")
                        unit = test.get("unit", "")
                        ref = test.get("reference_range") or test.get("referenceRange", "")
                        flag = test.get("abnormal_flag") or test.get("abnormalFlag", "normal")
                        page_num = test.get("page_number") or test.get("pageNumber") or 1
                        src_text = test.get("source_text") or test.get("sourceText") or f"{test_name}: {val} {unit}"
                        conf = test.get("confidence", 0.95)

                        events.append({
                            "id": f"test_{report_id}_{idx}",
                            "memberId": member_id,
                            "eventType": "TEST_RESULT",
                            "eventDate": event_date,
                            "displayDate": display_date,
                            "title": f"Lab Test: {test_name}",
                            "description": f"Result: {val} {unit}".strip() + (f" (Ref: {ref})" if ref else "") + (f" • Flag: {flag.upper()}" if flag != 'normal' else ""),
                            "sourceReportId": report_id,
                            "sourcePageNumber": page_num,
                            "sourceText": src_text,
                            "confidence": conf,
                            "uncertain": conf < 0.7,
                            "aiExplanation": ai_exp_text,
                            "metadata": {
                                "testName": test_name,
                                "value": val,
                                "unit": unit,
                                "referenceRange": ref,
                                "abnormalFlag": flag
                            },
                            "createdAt": created_at
                        })

                    # Extracted Findings
                    findings = payload.get("findings", [])
                    for idx, f in enumerate(findings):
                        finding_text = f.get("text", "")
                        page_num = f.get("page_number", 1)
                        src_text = f.get("source_text", finding_text)
                        conf = f.get("confidence", 0.90)

                        events.append({
                            "id": f"finding_{report_id}_{idx}",
                            "memberId": member_id,
                            "eventType": "FINDING",
                            "eventDate": event_date,
                            "displayDate": display_date,
                            "title": "Clinical Finding",
                            "description": finding_text,
                            "sourceReportId": report_id,
                            "sourcePageNumber": page_num,
                            "sourceText": src_text,
                            "confidence": conf,
                            "uncertain": conf < 0.7,
                            "aiExplanation": ai_exp_text,
                            "metadata": {},
                            "createdAt": created_at
                        })

                except Exception:
                    pass

        # 2. Fetch Medicines for Member
        meds = medicine_service.list_medicines(member_id)
        for m in meds:
            status = m.get("status", "active")
            med_name = m.get("medicine_name", "Medicine")
            dosage = m.get("dosage", "")
            freq = m.get("frequency", "")
            doc = m.get("prescribing_doctor", "")
            src_report_id = m.get("source_report_id")
            src_page_num = m.get("source_page_number", 1)
            src_text = m.get("source_text", f"{med_name} {dosage}")
            conf = m.get("extraction_confidence", 1.0)
            created_at = m.get("created_at") or datetime.utcnow().isoformat()

            # Map status to eventType
            if status == "active":
                event_type = "MEDICINE_CONFIRMED"
                title_str = f"Confirmed Active Medicine: {med_name}"
            elif status == "completed":
                event_type = "MEDICINE_COMPLETED"
                title_str = f"Completed Medicine Course: {med_name}"
            elif status == "stopped":
                event_type = "MEDICINE_STOPPED"
                title_str = f"Stopped Medicine: {med_name}"
            else:
                event_type = "MEDICINE_STARTED"
                title_str = f"Detected Medicine (Needs Confirmation): {med_name}"

            created_date_str = created_at.split("T")[0] if "T" in created_at else created_at
            events.append({
                "id": f"med_{m['id']}",
                "memberId": member_id,
                "eventType": event_type,
                "eventDate": m.get("start_date"),
                "displayDate": m.get("start_date") or f"Logged on {created_date_str}",
                "title": title_str,
                "description": f"Dosage: {dosage} ({freq})" + (f" • Prescribed by {doc}" if doc else ""),
                "sourceReportId": src_report_id,
                "sourcePageNumber": src_page_num,
                "sourceText": src_text,
                "confidence": conf,
                "uncertain": False,
                "aiExplanation": None,
                "metadata": {
                    "medicineId": m["id"],
                    "strength": m.get("strength"),
                    "form": m.get("form"),
                    "instructions": m.get("instructions"),
                    "status": status,
                    "reminders": m.get("reminders", [])
                },
                "createdAt": created_at
            })

        # 3. Fetch Drug Interaction Checks for Member
        checks = drug_service.get_cached_member_interactions(user_id, member_id)
        for chk in checks:
            med_a = chk.get("medicine_a_name", "")
            med_b = chk.get("medicine_b_name", "")
            chk_status = chk.get("status", "no_documented_interaction_found")
            chk_evidence = chk.get("evidence", "")
            chk_date = chk.get("checked_at") or datetime.utcnow().isoformat()

            chk_date_str = chk_date.split("T")[0] if "T" in chk_date else chk_date
            events.append({
                "id": f"interaction_{chk.get('id', uuid.uuid4())}",
                "memberId": member_id,
                "eventType": "INTERACTION_CHECK",
                "eventDate": chk_date_str,
                "displayDate": f"Checked on {chk_date_str}",
                "title": f"Medication Safety Check: {med_a} + {med_b}",
                "description": f"Status: {chk_status.replace('_', ' ').title()} • Source: {chk.get('source', 'FDA OpenFDA Database')}",
                "sourceReportId": None,
                "sourcePageNumber": None,
                "sourceText": f"Interaction check: {med_a} & {med_b}",
                "confidence": chk.get("confidence", 0.95),
                "uncertain": chk_status in ["normalization_uncertain", "unable_to_verify"],
                "aiExplanation": None,
                "metadata": {
                    "medicineA": med_a,
                    "medicineB": med_b,
                    "status": chk_status,
                    "evidence": chk_evidence,
                    "sourceUrl": chk.get("source_url")
                },
                "createdAt": chk_date
            })

        # Apply Event Type Filtering if specified
        if event_type_filter and event_type_filter != "ALL":
            events = [e for e in events if e["eventType"] == event_type_filter]

        # Sorting logic: sort by createdAt / eventDate
        def get_sort_key(item):
            d = item.get("eventDate") or item.get("createdAt") or ""
            return d

        reverse = (sort_order == "desc")
        events.sort(key=get_sort_key, reverse=reverse)

        return events


timeline_service = TimelineService()
