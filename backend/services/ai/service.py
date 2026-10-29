import os
import requests
import json
from typing import Optional, Dict, Any, List
from dotenv import load_dotenv

from services.extraction.base import StructuredMedicalResult
from services.ai.base import (
    BaseAIProvider,
    AIHealthStatus,
    AIExplanationResult,
    AIChatRequest,
    AIChatResponse,
    ChatMessage,
)
from services.ai.context_builder import MedicalAIContextBuilder
from services.ai.router import ai_router

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


class MedicalAIService:
    def __init__(self):
        self.router = ai_router

    def get_health_status(self) -> AIHealthStatus:
        """
        Returns structured health and capabilities of the active primary AI provider.
        """
        statuses = self.router.get_all_provider_statuses(test_live=False)
        for s in statuses:
            if s.online:
                return s
        return statuses[-1] if statuses else self.router.local_safe.health_check()

    def get_all_providers(self, test_live: bool = False) -> List[AIHealthStatus]:
        """
        Returns health status for all registered providers (Ollama, Gemini, OpenAI, Claude, Local).
        """
        return self.router.get_all_provider_statuses(test_live=test_live)

    def generate_report_explanation(
        self,
        report_id: str,
        structured_document: StructuredMedicalResult,
        language: str = "en"
    ) -> AIExplanationResult:
        result = self.router.generate_explanation(report_id, structured_document, target_language=language)
        self._persist_ai_explanation(report_id, result)
        return result

    def compare_reports(
        self,
        report_1_data: Dict[str, Any],
        report_2_data: Dict[str, Any],
        language: str = "en"
    ) -> Dict[str, Any]:
        """
        Compares two medical reports belonging to the same family member.
        Identifies numeric test value changes, newly added/removed tests, and medicine differences.
        Maintains strict medical safety & source page traceability.
        """
        r1_id = report_1_data.get("id", "Report 1")
        r2_id = report_2_data.get("id", "Report 2")
        r1_type = report_1_data.get("report_type") or report_1_data.get("file_name") or "Report 1"
        r2_type = report_2_data.get("report_type") or report_2_data.get("file_name") or "Report 2"
        r1_date = report_1_data.get("report_date") or report_1_data.get("created_at") or "Date N/A"
        r2_date = report_2_data.get("report_date") or report_2_data.get("created_at") or "Date N/A"

        changes = []
        sources = [
            {"report_id": r1_id, "label": f"{r1_type} ({r1_date})"},
            {"report_id": r2_id, "label": f"{r2_type} ({r2_date})"}
        ]

        # Extract structured tests from JSON
        t1_list = []
        t2_list = []
        try:
            if report_1_data.get("ai_summary"):
                s1 = json.loads(report_1_data["ai_summary"])
                t1_list = s1.get("tests", [])
            if report_2_data.get("ai_summary"):
                s2 = json.loads(report_2_data["ai_summary"])
                t2_list = s2.get("tests", [])
        except Exception:
            pass

        t1_dict = {t.get("test_name", "").lower(): t for t in t1_list if isinstance(t, dict) and t.get("test_name")}
        t2_dict = {t.get("test_name", "").lower(): t for t in t2_list if isinstance(t, dict) and t.get("test_name")}

        for t_name, item2 in t2_dict.items():
            v2 = f"{item2.get('value')} {item2.get('unit', '')}".strip()
            if t_name in t1_dict:
                item1 = t1_dict[t_name]
                v1 = f"{item1.get('value')} {item1.get('unit', '')}".strip()
                if v1 != v2:
                    changes.append({
                        "test_name": item2.get("test_name"),
                        "previous_value": v1,
                        "current_value": v2,
                        "status": "changed",
                        "change_summary": f"{item2.get('test_name')} changed from {v1} on {r1_date} to {v2} on {r2_date}."
                    })
                else:
                    changes.append({
                        "test_name": item2.get("test_name"),
                        "previous_value": v1,
                        "current_value": v2,
                        "status": "stable",
                        "change_summary": f"{item2.get('test_name')} remained stable at {v2}."
                    })
            else:
                changes.append({
                    "test_name": item2.get("test_name"),
                    "previous_value": "Not documented in earlier report",
                    "current_value": v2,
                    "status": "new",
                    "change_summary": f"{item2.get('test_name')} ({v2}) is newly documented on {r2_date}."
                })

        for t_name in t1_dict:
            if t_name not in t2_dict:
                v1 = f"{t1_dict[t_name].get('value')} {t1_dict[t_name].get('unit', '')}".strip()
                changes.append({
                    "test_name": t_name,
                    "previous_value": v1,
                    "current_value": "Not documented in recent report",
                    "status": "not_present",
                    "change_summary": f"{t_name} ({v1}) was present on {r1_date} but not listed on {r2_date}."
                })

        summary_text = (
            f"Comparison between {r1_type} ({r1_date}) and {r2_type} ({r2_date}):\n"
            + "\n".join([f"- {c['change_summary']}" for c in changes])
        )

        return {
            "comparison_title": f"Report Comparison: {r1_type} vs {r2_type}",
            "report_1_id": r1_id,
            "report_2_id": r2_id,
            "report_1_date": r1_date,
            "report_2_date": r2_date,
            "language": language,
            "comparison_summary": summary_text,
            "test_changes": changes,
            "sources_referenced": sources,
            "disclaimer": "Educational Comparison Notice: This comparison tracks factual value changes between reports. It is not a clinical diagnosis or treatment assessment."
        }

    def chat(self, user_id: str, request: AIChatRequest) -> AIChatResponse:
        # 1. Build context bundle (enforces RLS ownership verification internally)
        context, sources_used, uncertain_items = MedicalAIContextBuilder.build_patient_context_bundle(user_id, request.family_member_id)

        # 2. Generate chat response via intelligent multi-provider router
        return self.router.generate_chat_response(
            request=request,
            context=context,
            sources_used=sources_used,
            uncertain_information=uncertain_items
        )

    def _persist_ai_explanation(self, report_id: str, result: AIExplanationResult):
        payload = result.model_dump()

        # 1. Direct local SQLite update (0ms, zero network deadlock)
        try:
            from database import get_connection
            conn = get_connection()
            try:
                cursor = conn.cursor()
                cursor.execute("SELECT ai_summary FROM health_reports WHERE id = ?", (report_id,))
                row = cursor.fetchone()
                existing_summary = {}
                if row and row["ai_summary"]:
                    try:
                        existing_summary = json.loads(row["ai_summary"])
                    except Exception:
                        pass

                existing_summary["ai_explanation"] = payload
                cursor.execute("UPDATE health_reports SET ai_summary = ? WHERE id = ?", (json.dumps(existing_summary), report_id))
                conn.commit()
            finally:
                conn.close()
        except Exception as err:
            print(f"[_persist_ai_explanation] Local DB Persist error: {err}")

        # 2. Remote Supabase sync if configured (not localhost)
        if SUPABASE_URL and not any(h in SUPABASE_URL for h in ["localhost", "127.0.0.1", "0.0.0.0"]):
            headers = {
                "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
                "apikey": SERVICE_ROLE_KEY,
                "Content-Type": "application/json"
            }
            try:
                # Update health_reports.ai_summary and processing_status directly in Supabase
                requests.patch(
                    f"{SUPABASE_URL}/rest/v1/health_reports?id=eq.{report_id}",
                    headers=headers,
                    json={"ai_summary": json.dumps(payload), "processing_status": "completed"},
                    timeout=(4, 8)
                )
                ai_table_url = f"{SUPABASE_URL}/rest/v1/medical_ai_explanations"
                requests.delete(f"{ai_table_url}?report_id=eq.{report_id}", headers=headers, timeout=(3, 5))
                requests.post(ai_table_url, headers=headers, json={
                    "report_id": report_id,
                    "language": result.language,
                    "provider_name": result.provider_name,
                    "explanation_payload": payload
                }, timeout=(3, 5))
            except Exception as err:
                print(f"[_persist_ai_explanation] Remote persist error: {err}")


ai_service = MedicalAIService()
