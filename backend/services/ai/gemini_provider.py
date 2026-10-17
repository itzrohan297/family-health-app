import json
import time
import urllib.request
import urllib.error
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any

from services.extraction.base import StructuredMedicalResult
from services.ai.base import (
    BaseAIProvider,
    AIHealthStatus,
    AICapabilities,
    AIExplanationResult,
    ChatMessage,
    AIChatResponse,
    TestExplanationItem,
    MedicineExplanationItem,
)
from services.ai.config import (
    GEMINI_API_KEY,
    GEMINI_MODEL,
    GEMINI_TIMEOUT_SECONDS,
    GEMINI_GROUNDING_ENABLED,
)


class GoogleGeminiAIProvider(BaseAIProvider):
    """
    Google Gemini AI Provider with optional Google Search Grounding.
    Uses pure standard HTTP requests to generativelanguage.googleapis.com with zero external dependencies.
    """

    def __init__(
        self,
        api_key: str = GEMINI_API_KEY,
        model_name: str = GEMINI_MODEL,
        timeout: float = GEMINI_TIMEOUT_SECONDS,
        grounding_enabled: bool = GEMINI_GROUNDING_ENABLED,
    ):
        self.api_key = api_key
        self.model_name = model_name
        self.timeout = timeout
        self.grounding_enabled = grounding_enabled
        self.base_url = "https://generativelanguage.googleapis.com/v1beta"

    def health_check(self) -> AIHealthStatus:
        if not self.api_key:
            return AIHealthStatus(
                provider_name="Google Gemini",
                base_url=self.base_url,
                model_name=self.model_name,
                online=False,
                is_cloud=True,
                configured=False,
                last_error_category="missing_credentials",
                capabilities=AICapabilities(
                    text=True,
                    structured_output=True,
                    vision=True,
                    embeddings=True,
                    search_grounding=True,
                ),
                detail="GEMINI_API_KEY is not configured in .env.",
            )

        start_time = time.time()
        endpoint = f"{self.base_url}/models/{self.model_name}?key={self.api_key}"
        try:
            req = urllib.request.Request(endpoint, method="GET")
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                elapsed_ms = round((time.time() - start_time) * 1000, 2)
                if resp.status == 200:
                    return AIHealthStatus(
                        provider_name="Google Gemini",
                        base_url=self.base_url,
                        model_name=self.model_name,
                        online=True,
                        is_cloud=True,
                        configured=True,
                        latency_ms=elapsed_ms,
                        capabilities=AICapabilities(
                            text=True,
                            structured_output=True,
                            vision=True,
                            embeddings=True,
                            search_grounding=self.grounding_enabled,
                        ),
                        detail=f"Google Gemini model '{self.model_name}' is online and verified ({elapsed_ms}ms).",
                    )
        except urllib.error.HTTPError as he:
            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            category = "quota_exhausted" if he.code == 429 else "invalid_credentials" if he.code in [401, 403] else "service_error"
            return AIHealthStatus(
                provider_name="Google Gemini",
                base_url=self.base_url,
                model_name=self.model_name,
                online=False,
                is_cloud=True,
                configured=True,
                latency_ms=elapsed_ms,
                last_error_category=category,
                capabilities=AICapabilities(text=False, structured_output=False, vision=False, search_grounding=False),
                detail=f"Google Gemini HTTP {he.code} error ({category}).",
            )
        except Exception as e:
            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            return AIHealthStatus(
                provider_name="Google Gemini",
                base_url=self.base_url,
                model_name=self.model_name,
                online=False,
                is_cloud=True,
                configured=True,
                latency_ms=elapsed_ms,
                last_error_category="connection_error",
                capabilities=AICapabilities(text=False, structured_output=False, vision=False, search_grounding=False),
                detail=f"Google Gemini connection error: {str(e)}",
            )

        return AIHealthStatus(
            provider_name="Google Gemini",
            base_url=self.base_url,
            model_name=self.model_name,
            online=False,
            is_cloud=True,
            configured=bool(self.api_key),
            capabilities=AICapabilities(text=False, structured_output=False, vision=False, search_grounding=False),
            detail="Unknown Gemini verification status.",
        )

    def generate_chat_response(
        self,
        messages: List[ChatMessage],
        context: Optional[str] = None,
        target_language: str = "en",
        sources_used: Optional[List[Dict[str, Any]]] = None,
        uncertain_information: Optional[List[str]] = None,
        enable_search_grounding: bool = False,
    ) -> AIChatResponse:
        start_time = time.time()
        if not self.api_key:
            raise ValueError("Google Gemini API key not configured")

        endpoint = f"{self.base_url}/models/{self.model_name}:generateContent?key={self.api_key}"

        # Construct contents array
        gemini_contents = []
        system_instruction = (
            "You are a helpful and medically responsible Family Health AI Assistant. "
            "Explain information clearly in simple language. "
            "Never fabricate medical diagnoses. Always include source evidence where available.\n"
        )
        if context:
            system_instruction += f"\nAuthorized Patient Health Vault Context:\n{context}\n"

        for m in messages:
            role = "user" if m.role == "user" else "model"
            gemini_contents.append({
                "role": role,
                "parts": [{"text": m.content}]
            })

        payload: Dict[str, Any] = {
            "contents": gemini_contents,
            "systemInstruction": {
                "parts": [{"text": system_instruction}]
            },
            "generationConfig": {
                "temperature": 0.2,
                "maxOutputTokens": 1024,
            }
        }

        # Apply Google Search Grounding if requested and enabled
        use_grounding = enable_search_grounding and self.grounding_enabled
        if use_grounding:
            payload["tools"] = [{"googleSearch": {}}]

        req_bytes = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            endpoint,
            data=req_bytes,
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        elapsed_ms = round((time.time() - start_time) * 1000, 2)
        candidate = data.get("candidates", [{}])[0]
        content_parts = candidate.get("content", {}).get("parts", [])
        text_out = "".join(p.get("text", "") for p in content_parts if "text" in p)

        # Extract Grounding Metadata
        grounding_sources: List[Dict[str, Any]] = []
        grounding_meta = candidate.get("groundingMetadata", {})
        grounding_chunks = grounding_meta.get("groundingChunks", [])
        for chunk in grounding_chunks:
            web = chunk.get("web", {})
            if web.get("uri"):
                grounding_sources.append({
                    "title": web.get("title", "Google Search Result"),
                    "url": web.get("uri"),
                })

        return AIChatResponse(
            response_text=text_out or "No response generated.",
            sources_used=sources_used or [],
            grounding_sources=grounding_sources,
            uncertain_information=uncertain_information or [],
            provider_used=f"Google Gemini ({self.model_name})",
            is_fallback=False,
            grounded_search_used=len(grounding_sources) > 0,
            language=target_language,
            latency_ms=elapsed_ms,
            generated_at=datetime.now(timezone.utc).isoformat(),
        )

    def generate_explanation(
        self,
        structured_document: StructuredMedicalResult,
        target_language: str = "en",
    ) -> AIExplanationResult:
        if not self.api_key:
            raise ValueError("Google Gemini API key not configured")

        prompt = (
            f"Generate a clear, patient-friendly medical explanation for this document in language '{target_language}'.\n"
            f"Document Type: {structured_document.document_type}\n"
            f"Patient: {structured_document.patient_info.patient_name}\n"
            f"Tests: {json.dumps([t.model_dump() for t in structured_document.tests])}\n"
            f"Medicines: {json.dumps([m.model_dump() for m in structured_document.medicines])}\n"
            "Format your answer as JSON with: document_summary, test_explanations (array with test_name, extracted_value, abnormal_flag, explanation), "
            "medicine_information (array with medicine_name, dosage, explanation), important_document_findings (array of strings), uncertain_information (array of strings)."
        )

        endpoint = f"{self.base_url}/models/{self.model_name}:generateContent?key={self.api_key}"
        payload = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.1,
                "responseMimeType": "application/json"
            }
        }

        req = urllib.request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST"
        )

        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        candidate = data.get("candidates", [{}])[0]
        text_out = "".join(p.get("text", "") for p in candidate.get("content", {}).get("parts", []))

        parsed_json = {}
        try:
            parsed_json = json.loads(text_out)
        except Exception:
            pass

        return AIExplanationResult(
            document_id=structured_document.document_id,
            language=target_language,
            provider_name=f"Google Gemini ({self.model_name})",
            document_summary=parsed_json.get("document_summary", "Medical document processed via Gemini."),
            test_explanations=[TestExplanationItem(**t) for t in parsed_json.get("test_explanations", []) if isinstance(t, dict) and "test_name" in t],
            medicine_information=[MedicineExplanationItem(**m) for m in parsed_json.get("medicine_information", []) if isinstance(m, dict) and "medicine_name" in m],
            important_document_findings=parsed_json.get("important_document_findings", []),
            uncertain_information=parsed_json.get("uncertain_information", []),
            generated_at=datetime.now(timezone.utc).isoformat(),
        )
