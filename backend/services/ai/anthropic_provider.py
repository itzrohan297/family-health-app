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
    ANTHROPIC_API_KEY,
    ANTHROPIC_MODEL,
    ANTHROPIC_TIMEOUT_SECONDS,
)


class AnthropicClaudeProvider(BaseAIProvider):
    """
    Anthropic Claude Provider (Claude 3.5 Haiku / Sonnet).
    Uses direct Anthropic Messages API (https://api.anthropic.com/v1/messages).
    """

    def __init__(
        self,
        api_key: str = ANTHROPIC_API_KEY,
        model_name: str = ANTHROPIC_MODEL,
        timeout: float = ANTHROPIC_TIMEOUT_SECONDS,
    ):
        self.api_key = api_key
        self.model_name = model_name
        self.timeout = timeout
        self.base_url = "https://api.anthropic.com/v1"

    def health_check(self) -> AIHealthStatus:
        if not self.api_key:
            return AIHealthStatus(
                provider_name="Anthropic Claude",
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
                    embeddings=False,
                ),
                detail="ANTHROPIC_API_KEY is not configured in .env.",
            )

        start_time = time.time()
        # Ping with minimal token message to verify key & quota
        endpoint = f"{self.base_url}/messages"
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        }
        payload = {
            "model": self.model_name,
            "max_tokens": 5,
            "messages": [{"role": "user", "content": "ping"}],
        }

        try:
            req = urllib.request.Request(
                endpoint,
                data=json.dumps(payload).encode("utf-8"),
                headers=headers,
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                elapsed_ms = round((time.time() - start_time) * 1000, 2)
                if resp.status == 200:
                    return AIHealthStatus(
                        provider_name="Anthropic Claude",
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
                            embeddings=False,
                        ),
                        detail=f"Anthropic Claude model '{self.model_name}' is verified and online ({elapsed_ms}ms).",
                    )
        except urllib.error.HTTPError as he:
            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            category = "quota_exhausted" if he.code == 429 else "invalid_credentials" if he.code == 401 else "overloaded" if he.code == 529 else "service_error"
            return AIHealthStatus(
                provider_name="Anthropic Claude",
                base_url=self.base_url,
                model_name=self.model_name,
                online=False,
                is_cloud=True,
                configured=True,
                latency_ms=elapsed_ms,
                last_error_category=category,
                capabilities=AICapabilities(text=False, structured_output=False, vision=False),
                detail=f"Anthropic Claude HTTP {he.code} error ({category}).",
            )
        except Exception as e:
            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            return AIHealthStatus(
                provider_name="Anthropic Claude",
                base_url=self.base_url,
                model_name=self.model_name,
                online=False,
                is_cloud=True,
                configured=True,
                latency_ms=elapsed_ms,
                last_error_category="connection_error",
                capabilities=AICapabilities(text=False, structured_output=False, vision=False),
                detail=f"Anthropic Claude connection error: {str(e)}",
            )

        return AIHealthStatus(
            provider_name="Anthropic Claude",
            base_url=self.base_url,
            model_name=self.model_name,
            online=False,
            is_cloud=True,
            configured=bool(self.api_key),
            capabilities=AICapabilities(text=False, structured_output=False, vision=False),
            detail="Unknown Anthropic verification status.",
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
            raise ValueError("Anthropic API key not configured")

        endpoint = f"{self.base_url}/messages"
        system_content = (
            "You are a responsible Family Health AI Assistant. "
            "Explain medical concepts clearly in simple language. "
            "Do not fabricate diagnostic conclusions."
        )
        if context:
            system_content += f"\nAuthorized Patient Health Vault Context:\n{context}\n"

        anthropic_messages = [{"role": m.role, "content": m.content} for m in messages]

        payload = {
            "model": self.model_name,
            "max_tokens": 1024,
            "system": system_content,
            "messages": anthropic_messages,
            "temperature": 0.2,
        }

        req = urllib.request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "x-api-key": self.api_key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            method="POST"
        )

        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        elapsed_ms = round((time.time() - start_time) * 1000, 2)
        content_items = data.get("content", [])
        text_out = "".join(item.get("text", "") for item in content_items if item.get("type") == "text")

        return AIChatResponse(
            response_text=text_out or "No response generated.",
            sources_used=sources_used or [],
            grounding_sources=[],
            uncertain_information=uncertain_information or [],
            provider_used=f"Anthropic Claude ({self.model_name})",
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
            raise ValueError("Anthropic API key not configured")

        prompt = (
            f"Generate a clear, patient-friendly medical explanation for this document in language '{target_language}'.\n"
            f"Document Type: {structured_document.document_type}\n"
            f"Patient: {structured_document.patient_info.patient_name}\n"
            f"Tests: {json.dumps([t.model_dump() for t in structured_document.tests])}\n"
            f"Medicines: {json.dumps([m.model_dump() for m in structured_document.medicines])}\n"
            "Format your answer as valid JSON only, with keys: document_summary, test_explanations, medicine_information, important_document_findings, uncertain_information."
        )

        endpoint = f"{self.base_url}/messages"
        payload = {
            "model": self.model_name,
            "max_tokens": 1500,
            "system": "You are a specialized medical analysis system. Output only raw valid JSON without markdown fences.",
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.1,
        }

        req = urllib.request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "x-api-key": self.api_key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            method="POST"
        )

        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        content_items = data.get("content", [])
        text_out = "".join(item.get("text", "") for item in content_items if item.get("type") == "text")

        parsed_json = {}
        try:
            parsed_json = json.loads(text_out)
        except Exception:
            pass

        return AIExplanationResult(
            document_id=structured_document.document_id,
            language=target_language,
            provider_name=f"Anthropic Claude ({self.model_name})",
            document_summary=parsed_json.get("document_summary", "Medical document processed via Anthropic Claude."),
            test_explanations=[TestExplanationItem(**t) for t in parsed_json.get("test_explanations", []) if isinstance(t, dict) and "test_name" in t],
            medicine_information=[MedicineExplanationItem(**m) for m in parsed_json.get("medicine_information", []) if isinstance(m, dict) and "medicine_name" in m],
            important_document_findings=parsed_json.get("important_document_findings", []),
            uncertain_information=parsed_json.get("uncertain_information", []),
            generated_at=datetime.now(timezone.utc).isoformat(),
        )
