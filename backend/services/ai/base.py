from abc import ABC, abstractmethod
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

from services.extraction.base import StructuredMedicalResult


class TestExplanationItem(BaseModel):
    id: str = Field(default_factory=lambda: "")
    test_name: str
    extracted_value: str
    unit: Optional[str] = None
    abnormal_flag: str = "Normal"
    explanation: str
    page_number: int = 1
    source_text: str
    confidence: float = 1.0


class MedicineExplanationItem(BaseModel):
    id: str = Field(default_factory=lambda: "")
    medicine_name: str
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    explanation: str
    page_number: int = 1
    source_text: str
    confidence: float = 1.0


class AIExplanationResult(BaseModel):
    document_id: Optional[str] = None
    language: str = "en"
    provider_name: str = "LocalSafeAIProvider"
    document_summary: str
    test_explanations: List[TestExplanationItem] = Field(default_factory=list)
    abnormal_or_flagged_items: List[TestExplanationItem] = Field(default_factory=list)
    medicine_information: List[MedicineExplanationItem] = Field(default_factory=list)
    important_document_findings: List[str] = Field(default_factory=list)
    uncertain_information: List[str] = Field(default_factory=list)
    doctor_review_recommended: bool = True
    disclaimer: str = (
        "Medical Disclaimer: This AI explanation is an educational reference tool based strictly on extracted text from your document. "
        "It is NOT a medical diagnosis, prognosis, or prescription. Always consult a qualified physician or doctor regarding any medical condition or treatment."
    )
    generated_at: str = Field(default_factory=lambda: "")


class AICapabilities(BaseModel):
    text: bool = True
    structured_output: bool = True
    vision: bool = False
    embeddings: bool = False
    search_grounding: bool = False


class AIHealthStatus(BaseModel):
    model_config = {"protected_namespaces": ()}
    provider_name: str
    base_url: str
    model_name: str
    online: bool
    capabilities: AICapabilities
    detail: str
    is_cloud: bool = False
    configured: bool = True
    latency_ms: Optional[float] = None
    last_error_category: Optional[str] = None


class ChatMessage(BaseModel):
    role: str
    content: str


class AIChatRequest(BaseModel):
    family_member_id: str
    message: str
    language: str = "en"
    history: List[ChatMessage] = Field(default_factory=list)
    enable_search_grounding: bool = False


class GroundingSourceItem(BaseModel):
    title: str
    url: str
    snippet: Optional[str] = None


class AIChatResponse(BaseModel):
    response_text: str
    sources_used: List[Dict[str, Any]] = Field(default_factory=list)
    grounding_sources: List[Dict[str, Any]] = Field(default_factory=list)
    uncertain_information: List[str] = Field(default_factory=list)
    provider_used: str
    is_fallback: bool
    grounded_search_used: bool = False
    language: str = "en"
    latency_ms: Optional[float] = None
    disclaimer: str = (
        "Medical Disclaimer: This response is for informational/educational reference only based on provided family health records. "
        "It is NOT a medical diagnosis or prescription. Consult a licensed physician for healthcare advice."
    )
    generated_at: str = Field(default_factory=lambda: "")


class BaseAIProvider(ABC):
    """
    Abstract Base Class for Medical AI Providers.
    Defines capabilities, health checks, medical document explanation, and authorized context-bounded chat.
    """

    @abstractmethod
    def health_check(self) -> AIHealthStatus:
        """
        Returns structured health and capability status of the AI provider.
        """
        pass

    @abstractmethod
    def generate_explanation(
        self,
        structured_document: StructuredMedicalResult,
        target_language: str = "en"
    ) -> AIExplanationResult:
        """
        Generates safe, structured plain-language medical explanations based ONLY on extracted structured document data.
        """
        pass

    @abstractmethod
    def generate_chat_response(
        self,
        messages: List[ChatMessage],
        context: Optional[str] = None,
        target_language: str = "en",
        sources_used: Optional[List[Dict[str, Any]]] = None,
        uncertain_information: Optional[List[str]] = None,
        enable_search_grounding: bool = False
    ) -> AIChatResponse:
        """
        Generates a context-bounded medical chat response.
        """
        pass

    def generate_structured_json(
        self,
        prompt: str,
        schema: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Generates structured JSON output from a prompt. Default fallback implementation.
        """
        return {}
