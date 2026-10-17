from abc import ABC, abstractmethod
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class VisionCapabilities(BaseModel):
    image_input: bool = True
    text_extraction: bool = True
    structured_output: bool = True


class VisionHealthStatus(BaseModel):
    model_config = {"protected_namespaces": ()}
    provider_name: str
    base_url: str
    model_name: str
    online: bool
    capabilities: VisionCapabilities
    detail: str


class MedicineScanCandidate(BaseModel):
    medicine_name: Optional[str] = None
    brand_name: Optional[str] = None
    generic_name: Optional[str] = None
    strength: Optional[str] = None
    dosage_form: Optional[str] = None
    manufacturer: Optional[str] = None
    pack_size: Optional[str] = None
    visible_instructions: Optional[str] = None
    visible_batch_number: Optional[str] = None
    visible_expiry: Optional[str] = None
    confidence: float = 0.0


class MedicineScanResponse(BaseModel):
    success: bool = True
    provider_used: str
    is_fallback: bool = False
    candidate: MedicineScanCandidate = Field(default_factory=MedicineScanCandidate)
    uncertain_fields: List[str] = Field(default_factory=list)
    source_text: str = ""
    disclaimer: str = (
        "Medical Disclaimer: This scan extracts visibly supported text from the medicine label for your review. "
        "It is NOT a prescription, medical diagnosis, or dosage advice. Verify all details with your physician or pharmacist."
    )
    generated_at: str = Field(default_factory=lambda: "")


class BaseVisionProvider(ABC):
    """
    Abstract Base Class for Medicine Vision & Scanner Providers.
    Allows modular swap between local Ollama vision models (e.g. moondream/llava), hybrid OCR, or fallback engines.
    """

    @abstractmethod
    def health_check(self) -> VisionHealthStatus:
        """
        Returns structured health check and capability status of vision engine.
        """
        pass

    @abstractmethod
    def scan_medicine_image(self, image_bytes: bytes, filename: str) -> MedicineScanResponse:
        """
        Processes medicine label photo bytes and extracts visible medicine candidates.
        """
        pass
