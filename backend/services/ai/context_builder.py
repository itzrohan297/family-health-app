import os
import json
import requests
from typing import Dict, Any, Optional, List, Tuple
from fastapi import HTTPException
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


def make_supabase_request(method: str, url: str, **kwargs):
    session = requests.Session()
    adapter = requests.adapters.HTTPAdapter(max_retries=3)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    return session.request(method, url, **kwargs)


class MedicalAIContextBuilder:
    """
    Patient Context Builder for Authorized Health Assistant.
    Enforces strict RLS cross-user isolation: user MUST own family_member_id.
    Fetches minimal structured medical documents, active medicines, health metrics, and provenance metadata.
    """

    @staticmethod
    def verify_family_member_ownership(user_id: str, family_member_id: str) -> Dict[str, Any]:
        headers = {
            "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
            "apikey": SERVICE_ROLE_KEY
        }
        res = make_supabase_request("get", f"{SUPABASE_URL}/rest/v1/family_members?id=eq.{family_member_id}&user_id=eq.{user_id}", headers=headers)
        if res.status_code != 200 or not res.json():
            raise HTTPException(status_code=403, detail="Forbidden: You do not own or have access to this family member profile")

        return res.json()[0]

    @classmethod
    def build_patient_context_bundle(cls, user_id: str, family_member_id: str) -> Tuple[str, List[Dict[str, Any]], List[str]]:
        # 1. Verify ownership
        member = cls.verify_family_member_ownership(user_id, family_member_id)

        headers = {
            "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
            "apikey": SERVICE_ROLE_KEY
        }

        context_lines = []
        sources_used = []
        uncertain_items = []

        context_lines.append(f"PATIENT: {member.get('name', 'Patient')} ({member.get('relation', 'Self')}, Age: {member.get('age', 'N/A')}, Blood Group: {member.get('blood_group', 'N/A')})")

        allergies = member.get("allergies")
        if allergies:
            if isinstance(allergies, list):
                context_lines.append(f"ALLERGIES: {', '.join(allergies)}")
            else:
                context_lines.append(f"ALLERGIES: {allergies}")

        # 2. Fetch Active Medicines
        med_res = make_supabase_request("get", f"{SUPABASE_URL}/rest/v1/medicines?member_id=eq.{family_member_id}&order=created_at.desc&limit=10", headers=headers)
        if med_res.status_code == 200 and med_res.json():
            meds = med_res.json()
            context_lines.append("\nACTIVE MEDICATIONS:")
            for m in meds:
                med_name = m.get("medicine_name") or m.get("name") or "Medicine"
                dosage = m.get("dosage") or "N/A"
                freq = m.get("frequency") or "N/A"
                context_lines.append(f"- {med_name}: Dosage {dosage}, Frequency {freq}")
                if m.get("source_report_id"):
                    sources_used.append({
                        "report_id": m.get("source_report_id"),
                        "page_number": m.get("source_page_number", 1),
                        "source_text": m.get("source_text", f"Prescribed medication: {med_name}"),
                        "label": f"Medication: {med_name}"
                    })

        # 3. Fetch Recent Health Reports / Extracted Data
        rep_res = make_supabase_request("get", f"{SUPABASE_URL}/rest/v1/health_reports?member_id=eq.{family_member_id}&order=created_at.desc&limit=5", headers=headers)
        if rep_res.status_code == 200 and rep_res.json():
            reports = rep_res.json()
            context_lines.append("\nRECENT MEDICAL DOCUMENTS & TESTS:")
            for r in reports:
                r_id = r.get("id")
                r_type = r.get("report_type") or "Document"
                r_date = r.get("created_at", "")[:10]
                summary = r.get("ai_summary")

                sources_used.append({
                    "report_id": r_id,
                    "page_number": 1,
                    "source_text": f"Document: {r_type} dated {r_date}",
                    "label": f"Medical Report: {r_type}"
                })

                if summary:
                    try:
                        s_dict = json.loads(summary) if isinstance(summary, str) else summary
                        tests = s_dict.get("tests", [])
                        if tests:
                            test_str = ", ".join([f"{t.get('test_name')}: {t.get('value')} {t.get('unit','')}".strip() for t in tests[:5]])
                            context_lines.append(f"- {r_type} ({r_date}): {test_str}")
                        else:
                            context_lines.append(f"- {r_type} ({r_date})")

                        u_list = s_dict.get("uncertain_items", [])
                        for u in u_list:
                            if isinstance(u, dict):
                                uncertain_items.append(f"{u.get('field', 'Item')} (Page {u.get('page_number', 1)}): {u.get('reason', 'Uncertain OCR text')}")
                            elif isinstance(u, str):
                                uncertain_items.append(u)
                    except Exception:
                        context_lines.append(f"- {r_type} ({r_date})")
                else:
                    context_lines.append(f"- {r_type} ({r_date})")

        # 4. Fetch Recent Health Metrics
        met_res = make_supabase_request("get", f"{SUPABASE_URL}/rest/v1/health_metrics?member_id=eq.{family_member_id}&order=recorded_at.desc&limit=5", headers=headers)
        if met_res.status_code == 200 and met_res.json():
            metrics = met_res.json()
            context_lines.append("\nRECENT HEALTH METRICS:")
            for m in metrics:
                context_lines.append(f"- {m.get('metric_type')}: {m.get('value')} {m.get('unit','')}".strip() + f" (Recorded: {m.get('recorded_at','')[:10]})")

        return "\n".join(context_lines), sources_used, uncertain_items

    @classmethod
    def build_patient_context(cls, user_id: str, family_member_id: str) -> str:
        text, _, _ = cls.build_patient_context_bundle(user_id, family_member_id)
        return text
