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
    OPENAI_API_KEY,
    OPENAI_MODEL,
    OPENAI_TIMEOUT_SECONDS,
)


class OpenAIProvider(BaseAIProvider):
    """
    OpenAI Provider (GPT-4o / GPT-4o-mini).
    Communicates via OpenAI REST API with zero third-party dependencies.
    """

    def __init__(
        self,
        api_key: str = OPENAI_API_KEY,
        model_name: str = OPENAI_MODEL,
        timeout: float = OPENAI_TIMEOUT_SECONDS,
    ):
        self.api_key = api_key
        self.model_name = model_name
        self.timeout = timeout
        self.base_url = "https://api.openai.com/v1"

    def health_check(self) -> AIHealthStatus:
        if not self.api_key:
            return AIHealthStatus(
                provider_name="OpenAI",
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
                ),
                detail="OPENAI_API_KEY is not configured in .env.",
            )

        start_time = time.time()
        endpoint = f"{self.base_url}/models/{self.model_name}"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "User-Agent": "FamilyHealthApp/1.0",
        }
        try:
            req = urllib.request.Request(endpoint, headers=headers, method="GET")
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                elapsed_ms = round((time.time() - start_time) * 1000, 2)
                if resp.status == 200:
                    return AIHealthStatus(
                        provider_name="OpenAI",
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
                        ),
                        detail=f"OpenAI model '{self.model_name}' is verified and online ({elapsed_ms}ms).",
                    )
        except urllib.error.HTTPError as he:
            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            category = "quota_exhausted" if he.code == 429 else "invalid_credentials" if he.code == 401 else "service_error"
            return AIHealthStatus(
                provider_name="OpenAI",
                base_url=self.base_url,
                model_name=self.model_name,
                online=False,
                is_cloud=True,
                configured=True,
                latency_ms=elapsed_ms,
                last_error_category=category,
                capabilities=AICapabilities(text=False, structured_output=False, vision=False),
                detail=f"OpenAI HTTP {he.code} error ({category}).",
            )
        except Exception as e:
            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            return AIHealthStatus(
                provider_name="OpenAI",
                base_url=self.base_url,
                model_name=self.model_name,
                online=False,
                is_cloud=True,
                configured=True,
                latency_ms=elapsed_ms,
                last_error_category="connection_error",
                capabilities=AICapabilities(text=False, structured_output=False, vision=False),
                detail=f"OpenAI connection error: {str(e)}",
            )

        return AIHealthStatus(
            provider_name="OpenAI",
            base_url=self.base_url,
            model_name=self.model_name,
            online=False,
            is_cloud=True,
            configured=bool(self.api_key),
            capabilities=AICapabilities(text=False, structured_output=False, vision=False),
            detail="Unknown OpenAI verification state.",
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
            raise ValueError("OpenAI API key not configured")

        endpoint = f"{self.base_url}/chat/completions"
        system_content = (
            "You are a responsible Family Health AI Assistant. "
            "Explain health information clearly and accurately in simple language. "
            "Never fabricate medical findings."
        )
        if context:
            system_content += f"\nAuthorized Patient Health Vault Context:\n{context}\n"

        openai_messages = [{"role": "system", "content": system_content}]
        for m in messages:
            openai_messages.append({"role": m.role, "content": m.content})

        payload = {
            "model": self.model_name,
            "messages": openai_messages,
            "temperature": 0.2,
            "max_tokens": 1024,
        }

        req = urllib.request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
            },
            method="POST",
        )

        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        elapsed_ms = round((time.time() - start_time) * 1000, 2)
        choice = data.get("choices", [{}])[0]
        text_out = choice.get("message", {}).get("content", "")

        return AIChatResponse(
            response_text=text_out or "No response generated.",
            sources_used=sources_used or [],
            grounding_sources=[],
            uncertain_information=uncertain_information or [],
            provider_used=f"OpenAI ({self.model_name})",
            is_fallback=False,
            grounded_search_used=False,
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
            raise ValueError("OpenAI API key not configured")

        prompt = (
            f"Generate a clear, patient-friendly medical explanation for this document in language '{target_language}'.\n"
            f"Document Type: {structured_document.document_type}\n"
            f"Patient: {structured_document.patient_info.patient_name}\n"
            f"Tests: {json.dumps([t.model_dump() for t in structured_document.tests])}\n"
            f"Medicines: {json.dumps([m.model_dump() for m in structured_document.medicines])}\n"
            "Format your answer as a JSON object with: document_summary, test_explanations, medicine_information, important_document_findings, uncertain_information."
        )

        endpoint = f"{self.base_url}/chat/completions"
        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": "You are a medical explanation system. Output only valid JSON."},
                {"role": "user", "content": prompt},
            ],
            "response_format": {"type": "json_object"},
            "temperature": 0.1,
        }

        req = urllib.request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
            },
            method="POST",
        )

        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        choice = data.get("choices", [{}])[0]
        text_out = choice.get("message", {}).get("content", "")

        parsed_json = {}
        try:
            parsed_json = json.loads(text_out)
        except Exception:
            pass

        return AIExplanationResult(
            document_id=structured_document.document_id,
            language=target_language,
            provider_name=f"OpenAI ({self.model_name})",
            document_summary=parsed_json.get("document_summary", "Medical document processed via OpenAI."),
            test_explanations=[TestExplanationItem(**t) for t in parsed_json.get("test_explanations", []) if isinstance(t, dict) and "test_name" in t],
            medicine_information=[MedicineExplanationItem(**m) for m in parsed_json.get("medicine_information", []) if isinstance(m, dict) and "medicine_name" in m],
            important_document_findings=parsed_json.get("important_document_findings", []),
            uncertain_information=parsed_json.get("uncertain_information", []),
            generated_at=datetime.now(timezone.utc).isoformat(),
        )
