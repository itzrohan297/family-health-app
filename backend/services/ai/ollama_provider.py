import json
import urllib.request
import urllib.error
import datetime
from typing import List, Optional, Dict, Any

from services.extraction.base import StructuredMedicalResult
from services.ai.base import (
    BaseAIProvider,
    AIHealthStatus,
    AICapabilities,
    AIExplanationResult,
    TestExplanationItem,
    MedicineExplanationItem,
    ChatMessage,
    AIChatResponse,
)
from services.ai.config import LOCAL_AI_BASE_URL, LOCAL_AI_MODEL, LOCAL_AI_TIMEOUT_SECONDS


class LocalOllamaAIProvider(BaseAIProvider):
    """
    Real Self-Hosted Ollama AI Provider.
    Queries local Ollama HTTP API (http://127.0.0.1:11434).
    Dynamically discovers installed models, handles fallback when offline or no model exists.
    """

    def __init__(
        self,
        base_url: str = LOCAL_AI_BASE_URL,
        model_name: str = LOCAL_AI_MODEL,
        timeout: float = LOCAL_AI_TIMEOUT_SECONDS
    ):
        self.base_url = base_url.rstrip("/")
        self.model_name = model_name
        self.timeout = timeout

    def _get_available_models(self) -> List[str]:
        try:
            req = urllib.request.Request(f"{self.base_url}/api/tags", method="GET")
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                if resp.status == 200:
                    data = json.loads(resp.read().decode("utf-8"))
                    return [m.get("name", "") for m in data.get("models", []) if m.get("name")]
        except Exception:
            pass
        return []

    def health_check(self) -> AIHealthStatus:
        models = self._get_available_models()
        if not models:
            # Check if server is at least alive
            server_alive = False
            try:
                req = urllib.request.Request(f"{self.base_url}/", method="GET")
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    if resp.status == 200:
                        server_alive = True
            except Exception:
                server_alive = False

            if server_alive:
                return AIHealthStatus(
                    provider_name="Ollama",
                    base_url=self.base_url,
                    model_name=self.model_name,
                    online=False,
                    capabilities=AICapabilities(
                        text=False,
                        structured_output=False,
                        vision=False,
                        embeddings=False
                    ),
                    detail="Ollama HTTP server is running on port 11434, but no LLM models are pulled/installed."
                )
            else:
                return AIHealthStatus(
                    provider_name="Ollama",
                    base_url=self.base_url,
                    model_name=self.model_name,
                    online=False,
                    capabilities=AICapabilities(
                        text=False,
                        structured_output=False,
                        vision=False,
                        embeddings=False
                    ),
                    detail=f"Ollama server is unreachable at {self.base_url}."
                )

        selected_model = self.model_name
        # Match model prefix if exact match not found (e.g. qwen2.5:0.5b in qwen2.5:0.5b-instruct)
        matched_model = next((m for m in models if selected_model in m or m in selected_model), models[0])

        is_vision = any(kw in matched_model.lower() for kw in ["llava", "bakllava", "vision", "moondream"])

        return AIHealthStatus(
            provider_name="Ollama",
            base_url=self.base_url,
            model_name=matched_model,
            online=True,
            capabilities=AICapabilities(
                text=True,
                structured_output=True,
                vision=is_vision,
                embeddings=True
            ),
            detail=f"Ollama local LLM engine online with active model '{matched_model}'."
        )

    def _sanitize_explanation_dict(self, parsed: dict) -> dict:
        if not isinstance(parsed, dict):
            return parsed

        def sanitize_test_item(item, default_flag="Normal"):
            if isinstance(item, str):
                return {
                    "test_name": item,
                    "extracted_value": "N/A",
                    "explanation": item,
                    "source_text": item,
                    "abnormal_flag": default_flag
                }
            elif isinstance(item, dict):
                test_name = item.get("test_name") or item.get("name") or "Medical Test"
                extracted_value = item.get("extracted_value") or item.get("value") or "N/A"
                explanation = item.get("explanation") or item.get("description") or f"{test_name}: {extracted_value}"
                source_text = item.get("source_text") or item.get("source") or explanation
                abnormal_flag = item.get("abnormal_flag") or default_flag
                res = dict(item)
                res["test_name"] = str(test_name)
                res["extracted_value"] = str(extracted_value)
                res["explanation"] = str(explanation)
                res["source_text"] = str(source_text)
                res["abnormal_flag"] = str(abnormal_flag)
                return res
            return None

        def sanitize_med_item(item):
            if isinstance(item, str):
                return {
                    "medicine_name": item,
                    "explanation": item,
                    "source_text": item
                }
            elif isinstance(item, dict):
                medicine_name = item.get("medicine_name") or item.get("name") or "Medication"
                explanation = item.get("explanation") or item.get("description") or str(medicine_name)
                source_text = item.get("source_text") or item.get("source") or str(explanation)
                res = dict(item)
                res["medicine_name"] = str(medicine_name)
                res["explanation"] = str(explanation)
                res["source_text"] = str(source_text)
                return res
            return None

        if "test_explanations" in parsed and isinstance(parsed["test_explanations"], list):
            sanitized = [sanitize_test_item(i, "Normal") for i in parsed["test_explanations"]]
            parsed["test_explanations"] = [i for i in sanitized if i is not None]

        if "abnormal_or_flagged_items" in parsed and isinstance(parsed["abnormal_or_flagged_items"], list):
            sanitized = [sanitize_test_item(i, "Abnormal") for i in parsed["abnormal_or_flagged_items"]]
            parsed["abnormal_or_flagged_items"] = [i for i in sanitized if i is not None]

        if "medicine_information" in parsed and isinstance(parsed["medicine_information"], list):
            sanitized = [sanitize_med_item(i) for i in parsed["medicine_information"]]
            parsed["medicine_information"] = [i for i in sanitized if i is not None]

        return parsed

    def generate_explanation(
        self,
        structured_document: StructuredMedicalResult,
        target_language: str = "en"
    ) -> AIExplanationResult:
        models = self._get_available_models()
        if not models:
            raise RuntimeError("No Ollama models available for LLM inference")

        matched_model = next((m for m in models if self.model_name in m or m in self.model_name), models[0])

        system_prompt = (
            "You are an educational medical-document explanation assistant. You are not a doctor.\n"
            "Use ONLY the supplied structured document data.\n"
            "Never invent missing information.\n"
            "Never diagnose.\n"
            "Never prescribe.\n"
            "Never recommend stopping or starting medication.\n"
            "Do not alter numeric values, units, medicine names, test names or reference ranges.\n"
            "Clearly distinguish extracted facts from explanation.\n"
            "When information is uncertain, preserve the uncertainty.\n"
            "When source page information is provided, retain it.\n"
            f"Explanation language: {target_language}.\n"
            "Respond ONLY with a valid JSON object matching keys: document_summary, test_explanations, abnormal_or_flagged_items, medicine_information, important_document_findings, uncertain_information, doctor_review_recommended."
        )

        prompt_payload = {
            "model": matched_model,
            "messages": [
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": f"Structured Medical Data:\n{structured_document.model_dump_json()}"
                }
            ],
            "stream": False,
            "format": "json"
        }

        req_data = json.dumps(prompt_payload).encode("utf-8")
        req = urllib.request.Request(
            f"{self.base_url}/api/chat",
            data=req_data,
            headers={"Content-Type": "application/json"},
            method="POST"
        )

        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                if resp.status == 200:
                    resp_json = json.loads(resp.read().decode("utf-8"))
                    content = resp_json.get("message", {}).get("content", "")
                    parsed = json.loads(content)
                    parsed["provider_name"] = "Ollama"
                    if not parsed.get("document_summary"):
                        parsed["document_summary"] = "Medical document explanation based on structured extraction."
                    parsed = self._sanitize_explanation_dict(parsed)
                    return AIExplanationResult(**parsed)
                else:
                    raise RuntimeError(f"Ollama HTTP status {resp.status}")
        except Exception as parse_err:
            print(f"[OllamaProvider] Initial response/JSON error: {parse_err}. Attempting schema correction retry...")
            # Correction retry
            correction_payload = {
                "model": matched_model,
                "messages": [
                    {
                        "role": "system",
                        "content": system_prompt + "\nReturn ONLY valid JSON matching AIExplanationResult schema."
                    },
                    {
                        "role": "user",
                        "content": f"Structured Medical Data:\n{structured_document.model_dump_json()}"
                    }
                ],
                "stream": False,
                "format": "json"
            }
            req_data2 = json.dumps(correction_payload).encode("utf-8")
            req2 = urllib.request.Request(
                f"{self.base_url}/api/chat",
                data=req_data2,
                headers={"Content-Type": "application/json"},
                method="POST"
            )
            with urllib.request.urlopen(req2, timeout=self.timeout) as resp2:
                if resp2.status == 200:
                    resp_json2 = json.loads(resp2.read().decode("utf-8"))
                    content2 = resp_json2.get("message", {}).get("content", "")
                    parsed2 = json.loads(content2)
                    parsed2["provider_name"] = "Ollama"
                    if not parsed2.get("document_summary"):
                        parsed2["document_summary"] = "Medical document explanation based on structured extraction."
                    parsed2 = self._sanitize_explanation_dict(parsed2)
                    return AIExplanationResult(**parsed2)
            raise parse_err

    def generate_chat_response(
        self,
        messages: List[ChatMessage],
        context: Optional[str] = None,
        target_language: str = "en",
        sources_used: Optional[List[Dict[str, Any]]] = None,
        uncertain_information: Optional[List[str]] = None,
        enable_search_grounding: bool = False,
        **kwargs
    ) -> AIChatResponse:
        models = self._get_available_models()
        if not models:
            raise RuntimeError("No Ollama models available for local LLM inference")

        matched_model = next((m for m in models if self.model_name in m or m in self.model_name), models[0])

        system_instruction = (
            "You are a family health educational assistant. "
            "You ONLY answer based on the provided authorized family health context.\n"
            "STRICT RULES:\n"
            "1. DO NOT diagnose diseases or give direct medical prognosis.\n"
            "2. DO NOT prescribe medications or alter prescribed dosages.\n"
            "3. DO NOT alter raw numeric values, units, medicine names, or test identifiers.\n"
            "4. Respond in language code: " + target_language + ".\n"
            "5. Always advise consulting a qualified physician."
        )

        formatted_messages = [{"role": "system", "content": system_instruction}]

        if context:
            formatted_messages.append({
                "role": "system",
                "content": f"AUTHORIZING PATIENT HEALTH CONTEXT:\n{context}"
            })

        for msg in messages:
            formatted_messages.append({"role": msg.role, "content": msg.content})

        payload = {
            "model": matched_model,
            "messages": formatted_messages,
            "stream": False
        }

        req_data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            f"{self.base_url}/api/chat",
            data=req_data,
            headers={"Content-Type": "application/json"},
            method="POST"
        )

        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            if resp.status == 200:
                res_data = json.loads(resp.read().decode("utf-8"))
                raw_reply = res_data.get("message", {}).get("content", "").strip()
                now_str = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

                return AIChatResponse(
                    response_text=raw_reply,
                    sources_used=sources_used or [],
                    uncertain_information=uncertain_information or [],
                    provider_used="ollama",
                    is_fallback=False,
                    language=target_language,
                    disclaimer=(
                        "Medical Disclaimer: This response was generated by self-hosted local LLM for educational reference only. "
                        "It is NOT a medical diagnosis or prescription. Consult a licensed physician for medical advice."
                    ),
                    generated_at=now_str
                )
            else:
                raise RuntimeError(f"Ollama HTTP error status {resp.status}")
