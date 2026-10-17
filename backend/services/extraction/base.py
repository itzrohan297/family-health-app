from abc import ABC, abstractmethod
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

from services.ocr.base import OCRDocumentResult


class PatientInformation(BaseModel):
    patient_name: Optional[str] = None
    age: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[str] = None
    patient_id: Optional[str] = None
    address: Optional[str] = None
    document_date: Optional[str] = None
    collection_date: Optional[str] = None
    issue_date: Optional[str] = None
    admission_date: Optional[str] = None
    discharge_date: Optional[str] = None
    doctor_name: Optional[str] = None
    department: Optional[str] = None
    hospital_name: Optional[str] = None


class ExtractedTest(BaseModel):
    id: str = Field(default_factory=lambda: "")
    test_name: str
    value: str
    unit: Optional[str] = None
    reference_range: Optional[str] = None
    abnormal_flag: str = "Normal"  # Normal, High, Low, Abnormal, Critical
    test_date: Optional[str] = None
    page_number: int = 1
    source_text: str = ""
    confidence: float = 1.0
    is_uncertain: bool = False
    uncertainty_reason: Optional[str] = None


class PrescribedMedicine(BaseModel):
    id: str = Field(default_factory=lambda: "")
    medicine_name: str
    strength: Optional[str] = None
    dosage: Optional[str] = None
    form: Optional[str] = None
    frequency: Optional[str] = None
    duration: Optional[str] = None
    route: Optional[str] = None
    instructions: Optional[str] = None
    prescribed_by: Optional[str] = None
    page_number: int = 1
    source_text: str = ""
    confidence: float = 1.0
    is_uncertain: bool = False
    uncertainty_reason: Optional[str] = None


class VitalSign(BaseModel):
    id: str = Field(default_factory=lambda: "")
    vital_name: str
    value: str
    unit: Optional[str] = None
    page_number: int = 1
    source_text: str = ""
    confidence: float = 1.0


class ImportantFinding(BaseModel):
    id: str = Field(default_factory=lambda: "")
    text: str
    page_number: int = 1
    source_text: str = ""
    confidence: float = 1.0


class AllergyItem(BaseModel):
    id: str = Field(default_factory=lambda: "")
    allergen: str
    reaction: Optional[str] = None
    page_number: int = 1
    source_text: str = ""
    confidence: float = 1.0


class FollowupInstruction(BaseModel):
    id: str = Field(default_factory=lambda: "")
    instruction: str
    page_number: int = 1
    source_text: str = ""
    confidence: float = 1.0


class UncertainInformation(BaseModel):
    id: str = Field(default_factory=lambda: "")
    field: str
    reason: str
    raw_snippet: Optional[str] = None
    page_number: int = 1
    confidence: float = 0.5


class StructuredMedicalResult(BaseModel):
    document_id: Optional[str] = None
    report_id: Optional[str] = None
    document_type: str = "Medical Report"
    detected_language: str = "unknown"
    summary: Optional[str] = None
    extraction_status: str = "completed"  # queued, processing, completed, partially_completed, requires_review, failed
    patient_info: PatientInformation = Field(default_factory=PatientInformation)
    tests: List[ExtractedTest] = Field(default_factory=list)
    medicines: List[PrescribedMedicine] = Field(default_factory=list)
    vitals: List[VitalSign] = Field(default_factory=list)
    diagnoses: List[ImportantFinding] = Field(default_factory=list)
    findings: List[ImportantFinding] = Field(default_factory=list)
    allergies: List[AllergyItem] = Field(default_factory=list)
    followup_instructions: List[FollowupInstruction] = Field(default_factory=list)
    uncertain_items: List[UncertainInformation] = Field(default_factory=list)
    requires_review: bool = False
    extraction_confidence: float = 1.0
    source_pages: List[int] = Field(default_factory=list)


class BaseExtractionProvider(ABC):
    """
    Abstract Base Class for Medical Extraction Engine Providers.
    Allows modular replacement with local NLP/heuristic/model extractors.
    """

    @abstractmethod
    def extract_medical_data(self, ocr_result: OCRDocumentResult) -> StructuredMedicalResult:
        """
        Parses multi-page OCR document result into structured medical entities.
        """
        pass
