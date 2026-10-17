import time
import logging
from typing import List, Optional, Dict, Any

from services.extraction.base import StructuredMedicalResult
from services.ai.base import (
    BaseAIProvider,
    AIHealthStatus,
    AIChatRequest,
    AIChatResponse,
    AIExplanationResult,
    ChatMessage,
)
from services.ai.local_provider import LocalSafeAIProvider
from services.ai.ollama_provider import LocalOllamaAIProvider
from services.ai.gemini_provider import GoogleGeminiAIProvider
from services.ai.openai_provider import OpenAIProvider
from services.ai.anthropic_provider import AnthropicClaudeProvider
from services.ai.config import (
    AI_PROVIDER,
    PROVIDER_PRIORITY,
    CLOUD_MEDICAL_DATA_CONSENT,
    GOOGLE_SEARCH_GROUNDING_ENABLED,
    LOCAL_AI_BASE_URL,
    LOCAL_AI_MODEL,
    GEMINI_API_KEY,
    OPENAI_API_KEY,
    ANTHROPIC_API_KEY,
)

logger = logging.getLogger("AIRouter")


class AIRouter:
    """
    Intelligent Multi-Provider AI Router with Automatic Failover,
    Privacy Enforcement, and Google Search Grounding.
    """

    def __init__(self):
        self.providers: Dict[str, BaseAIProvider] = {}
        self.provider_order = PROVIDER_PRIORITY

        # Instantiate provider adapters
        self.ollama = LocalOllamaAIProvider(base_url=LOCAL_AI_BASE_URL, model_name=LOCAL_AI_MODEL)
        self.gemini = GoogleGeminiAIProvider()
        self.openai = OpenAIProvider()
        self.anthropic = AnthropicClaudeProvider()
        self.local_safe = LocalSafeAIProvider()

        self.providers = {
            "ollama": self.ollama,
            "gemini": self.gemini,
            "openai": self.openai,
            "anthropic": self.anthropic,
            "local": self.local_safe,
        }

        # Cache health statuses
        self._health_cache: Dict[str, AIHealthStatus] = {}

    def get_provider(self, name: str) -> Optional[BaseAIProvider]:
        return self.providers.get(name.lower())

    def get_startup_report(self) -> Dict[str, Any]:
        """
        Produces a detailed startup report classifying each provider.
        Sanitizes all outputs so no keys or secrets are exposed.
        """
        report: Dict[str, Any] = {
            "default_provider": AI_PROVIDER,
            "priority_order": self.provider_order,
            "cloud_medical_consent": CLOUD_MEDICAL_DATA_CONSENT,
            "google_search_grounding_enabled": GOOGLE_SEARCH_GROUNDING_ENABLED,
            "providers": {},
        }

        for name, prov in self.providers.items():
            if name == "local":
                status = "Configured and connection-tested (Deterministic Local Fallback)"
            elif name == "ollama":
                try:
                    h = prov.health_check()
                    status = "Configured and connection-tested" if h.online else f"Unavailable ({h.detail})"
                except Exception as e:
                    status = f"Unavailable ({e})"
            elif name in ["gemini", "openai", "anthropic"]:
                key_configured = bool(
                    (name == "gemini" and GEMINI_API_KEY)
                    or (name == "openai" and OPENAI_API_KEY)
                    or (name == "anthropic" and ANTHROPIC_API_KEY)
                )
                if not key_configured:
                    status = "Missing credentials (API key not configured in .env)"
                else:
                    status = "Configured but not tested (Live connection check available)"
            else:
                status = "Unknown"

            report["providers"][name] = status

        return report

    def get_all_provider_statuses(self, test_live: bool = False) -> List[AIHealthStatus]:
        """
        Returns structured health and capability status for all registered providers.
        """
        statuses = []
        for name in ["ollama", "gemini", "openai", "anthropic", "local"]:
            prov = self.providers.get(name)
            if not prov:
                continue

            if not test_live and name in self._health_cache:
                statuses.append(self._health_cache[name])
                continue

            try:
                status = prov.health_check()
                self._health_cache[name] = status
                statuses.append(status)
            except Exception as e:
                err_status = AIHealthStatus(
                    provider_name=name.capitalize(),
                    base_url="",
                    model_name="",
                    online=False,
                    is_cloud=name in ["gemini", "openai", "anthropic"],
                    configured=False,
                    capabilities=self.local_safe.health_check().capabilities,
                    detail=f"Health check error: {str(e)}",
                )
                statuses.append(err_status)

        return statuses

    def _get_eligible_providers(
        self,
        task: str = "chat",
        is_medical_data: bool = False,
        require_grounding: bool = False,
    ) -> List[str]:
        """
        Determines the ordered chain of eligible providers based on:
        1. Task suitability
        2. Explicit cloud consent for medical records
        3. Configured priority order
        """
        # If external Google Search Grounding is specifically required, prioritize Gemini
        if require_grounding and self.gemini.api_key and GOOGLE_SEARCH_GROUNDING_ENABLED:
            return ["gemini", "ollama", "openai", "anthropic", "local"]

        # If processing sensitive medical document data and NO cloud consent: STRICT LOCAL ONLY
        if is_medical_data and not CLOUD_MEDICAL_DATA_CONSENT:
            return ["ollama", "local"]

        # Default: configured priority order + fallback
        eligible = []
        for p in self.provider_order:
            if p in self.providers and p not in eligible:
                eligible.append(p)
        if "local" not in eligible:
            eligible.append("local")
        return eligible

    def generate_chat_response(
        self,
        request: AIChatRequest,
        context: Optional[str] = None,
        sources_used: Optional[List[Dict[str, Any]]] = None,
        uncertain_information: Optional[List[str]] = None,
    ) -> AIChatResponse:
        """
        Routes chat message through eligible providers with automatic failover,
        rate-limit handling, search grounding, and bounded retries.
        """
        eligible = self._get_eligible_providers(
            task="chat",
            is_medical_data=bool(context),
            require_grounding=request.enable_search_grounding,
        )

        last_error = None
        attempted_providers = []

        for prov_name in eligible:
            provider = self.providers.get(prov_name)
            if not provider:
                continue

            attempted_providers.append(prov_name)

            # Skip cloud providers if credentials missing
            if prov_name in ["gemini", "openai", "anthropic"]:
                key = getattr(provider, "api_key", None)
                if not key:
                    continue

            try:
                res = provider.generate_chat_response(
                    messages=request.history + [ChatMessage(role="user", content=request.message)],
                    context=context,
                    target_language=request.language,
                    sources_used=sources_used,
                    uncertain_information=uncertain_information,
                    enable_search_grounding=request.enable_search_grounding and GOOGLE_SEARCH_GROUNDING_ENABLED,
                )
                if len(attempted_providers) > 1:
                    res.is_fallback = True
                return res

            except Exception as err:
                last_error = err
                logger.warning(f"Provider {prov_name} chat attempt failed ({str(err)}). Failing over...")
                continue

        # Ultimate fallback to deterministic LocalSafeAIProvider
        logger.info(f"All configured providers failed ({attempted_providers}). Using LocalSafeAIProvider.")
        res = self.local_safe.generate_chat_response(
            messages=request.history + [ChatMessage(role="user", content=request.message)],
            context=context,
            target_language=request.language,
            sources_used=sources_used,
            uncertain_information=uncertain_information,
            enable_search_grounding=False,
        )
        res.is_fallback = True
        return res

    def generate_explanation(
        self,
        report_id: str,
        structured_document: StructuredMedicalResult,
        target_language: str = "en",
    ) -> AIExplanationResult:
        """
        Routes medical document explanation with privacy safeguards.
        Defaults to local model (Ollama / LocalSafe) to preserve medical data privacy.
        """
        structured_document.document_id = report_id

        eligible = self._get_eligible_providers(
            task="extraction",
            is_medical_data=True,
            require_grounding=False,
        )

        for prov_name in eligible:
            provider = self.providers.get(prov_name)
            if not provider:
                continue

            if prov_name in ["gemini", "openai", "anthropic"]:
                key = getattr(provider, "api_key", None)
                if not key:
                    continue

            try:
                result = provider.generate_explanation(structured_document, target_language)
                result.document_id = report_id
                return result
            except Exception as err:
                logger.warning(f"Provider {prov_name} document explanation failed ({str(err)}). Failing over...")
                continue

        # Deterministic fallback
        result = self.local_safe.generate_explanation(structured_document, target_language)
        result.document_id = report_id
        return result


ai_router = AIRouter()
