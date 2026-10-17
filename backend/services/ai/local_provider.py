import uuid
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

TEST_EXPLANATION_TEMPLATES = {
    "Hemoglobin": "Hemoglobin is an oxygen-binding protein in red blood cells that transports oxygen throughout the body.",
    "Fasting Blood Sugar": "Fasting Blood Sugar measures blood glucose levels after an overnight fast to evaluate glucose metabolism.",
    "Serum Creatinine": "Serum Creatinine is a metabolic waste product filtered by the kidneys, commonly used to assess renal function.",
    "Platelet Count": "Platelet Count measures blood clotting cells that help prevent bleeding and assist wound healing.",
    "Total Cholesterol": "Total Cholesterol measures the total amount of lipids in the blood, including HDL and LDL components.",
    "HDL Cholesterol": "HDL (High-Density Lipoprotein) is often referred to as 'good cholesterol' as it helps carry cholesterol away from arteries.",
    "LDL Cholesterol": "LDL (Low-Density Lipoprotein) is responsible for transporting cholesterol to tissues.",
    "Triglycerides": "Triglycerides are a type of fat (lipid) found in the blood used for cellular energy storage.",
    "Blood Pressure": "Blood Pressure measures the arterial pressure during heart contraction (systolic) and relaxation (diastolic).",
}

EXPLANATION_PREFIXES = {
    "en": {
        "summary": "Document Summary for {name}: Medical record dated {date} containing {tests_cnt} test result(s) and {vitals_cnt} vital sign(s).",
        "flagged_note": "Value flagged as {flag}. Please review this result with your consulting doctor.",
        "normal_note": "Value is within standard educational reference limits. Confirm with your doctor.",
        "med_note": "Prescribed medication. Take strictly as directed by your physician.",
        "disclaimer": "Medical Disclaimer: This AI explanation is an educational reference tool based strictly on extracted text from your document. It is NOT a medical diagnosis, prognosis, or prescription. Always consult a qualified physician or doctor regarding any medical condition or treatment.",
        "chat_prefix": "Based on the provided health records for this family member:",
    },
    "hi": {
        "summary": "{name} के लिए दस्तावेज़ सारांश: चिकित्सा रिकॉर्ड दिनांक {date} जिसमें {tests_cnt} परीक्षण परिणाम शामिल हैं।",
        "flagged_note": "मान को {flag} के रूप में चिह्नित किया गया है। कृपया डॉक्टर से समीक्षा करें।",
        "normal_note": "मान मानक शैक्षणिक संदर्भ सीमाओं के भीतर है।",
        "med_note": "निर्धारित दवा। अपने चिकित्सक द्वारा निर्देशित अनुसार ही लें।",
        "disclaimer": "चिकित्सा अस्वीकरण: यह व्याख्या केवल शैक्षणिक संदर्भ के लिए है। यह कोई चिकित्सा निदान नहीं है।",
        "chat_prefix": "इस परिवार के सदस्य के उपलब्ध स्वास्थ्य रिकॉर्ड के आधार पर:",
    },
    "gu": {
        "summary": "{name} માટે દસ્તાવેજ સારાંશ: તબીબી રેકોર્ડ તારીખ {date}.",
        "flagged_note": "મૂલ્યને {flag} તરીકે ચિહ્નિત કરવામાં આવ્યું છે. તમારા ડૉક્ટર સાથે સમીક્ષા કરો.",
        "normal_note": "મૂલ્ય પ્રમાણભૂત સંદર્ભ સીમાઓ અનુસાર છે.",
        "med_note": "નિયત દવા. તમારા ડૉક્ટર મુજબ લો.",
        "disclaimer": "તબીબી અસ્વીકરણ: આ સ્પષ્ટતા માત્ર શૈક્ષણિક સાધન છે. આ તબીબી નિદાન નથી.",
        "chat_prefix": "આ કુટુંબના સભ્યના આરોગ્ય રેકોર્ડ આધારે:",
    },
    "ta": {
        "summary": "{name} க்கான ஆவணச் சுருக்கம்: மருத்துவ அறிக்கை நாள் {date}.",
        "flagged_note": "மதிப்பு {flag} என குறிக்கப்பட்டுள்ளது.",
        "normal_note": "மதிப்பு இயல்பான வரம்பிற்குள் உள்ளது.",
        "med_note": "மருத்துவர் பரிந்துரைத்த மருந்து.",
        "disclaimer": "மருத்துவ மறுப்பு: இந்த விளக்கம் கல்வி நோக்கங்களுக்காக மட்டுமே.",
        "chat_prefix": "குடும்ப உறுப்பினரின் மருத்துவ பதிவுகளின் அடிப்படையில்:",
    },
    "te": {
        "summary": "{name} కొరకు పత్ర సారాంశం: వైద్య నివేదిక తేదీ {date}.",
        "flagged_note": "విలువ {flag} గా గుర్తించబడింది.",
        "normal_note": "విలువ సాధారణ పరిధిలో ఉంది.",
        "med_note": "వైద్యుడు సూచించిన ఔషధం.",
        "disclaimer": "వైద్య నిరాకరణ: ఈ వివరణ సమాచారం కొరకు మాత్రమే.",
        "chat_prefix": "ఈ కుటుంబ సభ్యుని ఆరోగ్య రికార్డుల ఆధారంగా:",
    },
    "ml": {
        "summary": "{name} എന്ന രോഗിയുടെ വിവരങ്ങൾ അടങ്ങിയ മെഡിക്കൽ റെക്കോർഡ് തീയതി {date}.",
        "flagged_note": "മൂല്യം {flag} ആയി അടയാളപ്പെടുത്തിയിരിക്കുന്നു.",
        "normal_note": "മൂല്യം സാധാരണ പരിധിയിലാണ്.",
        "med_note": "ഡോക്ടർ നിർദ്ദേശിച്ച മരുന്ന്.",
        "disclaimer": "മെഡിക്കൽ നിരാകരണം: ഈ വിവരങ്ങൾ വിദ്യാഭ്യാസ ആവശ്യങ്ങൾക്ക് മാത്രമുള്ളതാണ്.",
        "chat_prefix": "കുടുംബാംഗത്തിന്റെ ഹെൽത്ത് റെക്കോർഡുകളെ അടിസ്ഥാനമാക്കി:",
    },
    "kn": {
        "summary": "{name} ಅವರ ವೈದ್ಯಕೀಯ ದಾಖಲೆ ದಿನಾಂಕ {date}.",
        "flagged_note": "ಮೌಲ್ಯವನ್ನು {flag} ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ.",
        "normal_note": "ಮೌಲ್ಯವು ಸಾಮಾನ್ಯ ಮಿತಿಯಲ್ಲಿದೆ.",
        "med_note": "ವೈದ್ಯರು ಸೂಚಿಸಿದ ಔಷಧ.",
        "disclaimer": "ವೈದ್ಯಕೀಯ ಹಕ್ಕುತ್ಯಾಗ: ಈ ವಿವರಣೆಯು ಶೈಧಿಕ ಉದ್ದೇಶಕ್ಕಾಗಿ ಮಾತ್ರ.",
        "chat_prefix": "ఈ కుటుంబ సభ్యుల ఆరోగ్య దాఖಲೆಗಳ ఆధారంగా:",
    },
}


class LocalSafeAIProvider(BaseAIProvider):
    """
    Local Educational Reference Provider.
    Used as a fallback when no local LLM runtime (e.g. Ollama) is active or available.
    Explicitly flags is_fallback=True and provider_name="LocalSafeAIProvider".
    """

    def health_check(self) -> AIHealthStatus:
        return AIHealthStatus(
            provider_name="LocalSafeAIProvider",
            base_url="internal",
            model_name="rule-based-v1",
            online=True,
            capabilities=AICapabilities(
                text=True,
                structured_output=True,
                vision=False,
                embeddings=False
            ),
            detail="Local rule-based fallback provider active."
        )

    def generate_explanation(
        self,
        structured_document: StructuredMedicalResult,
        target_language: str = "en"
    ) -> AIExplanationResult:
        lang = target_language if target_language in EXPLANATION_PREFIXES else "en"
        prefixes = EXPLANATION_PREFIXES[lang]

        p_info = structured_document.patient_info
        p_name = p_info.patient_name or "Patient"
        doc_date = p_info.document_date or "N/A"

        tests_cnt = len(structured_document.tests)
        vitals_cnt = len(structured_document.vitals)

        doc_summary = prefixes["summary"].format(
            name=p_name,
            date=doc_date,
            tests_cnt=tests_cnt,
            vitals_cnt=vitals_cnt
        )

        test_explanations: List[TestExplanationItem] = []
        flagged_items: List[TestExplanationItem] = []

        for t in structured_document.tests:
            base_info = TEST_EXPLANATION_TEMPLATES.get(
                t.test_name,
                f"{t.test_name} is a diagnostic laboratory parameter evaluated in clinical testing."
            )
            note = prefixes["flagged_note"].format(flag=t.abnormal_flag) if t.abnormal_flag in ["High", "Low", "Abnormal", "Critical"] else prefixes["normal_note"]
            full_exp = f"{base_info} {note}"

            item = TestExplanationItem(
                id=t.id or uuid.uuid4().hex[:8],
                test_name=t.test_name,
                extracted_value=f"{t.value} {t.unit or ''}".strip(),
                unit=t.unit,
                abnormal_flag=t.abnormal_flag,
                explanation=full_exp,
                page_number=t.page_number,
                source_text=t.source_text,
                confidence=t.confidence
            )

            test_explanations.append(item)
            if t.abnormal_flag in ["High", "Low", "Abnormal", "Critical"]:
                flagged_items.append(item)

        for v in structured_document.vitals:
            base_info = TEST_EXPLANATION_TEMPLATES.get(
                v.vital_name,
                f"{v.vital_name} is a fundamental physiological vital sign."
            )
            full_exp = f"{base_info} {prefixes['normal_note']}"

            item = TestExplanationItem(
                id=v.id or uuid.uuid4().hex[:8],
                test_name=v.vital_name,
                extracted_value=f"{v.value} {v.unit or ''}".strip(),
                unit=v.unit,
                abnormal_flag="Normal",
                explanation=full_exp,
                page_number=v.page_number,
                source_text=v.source_text,
                confidence=v.confidence
            )
            test_explanations.append(item)

        med_explanations: List[MedicineExplanationItem] = []
        for m in structured_document.medicines:
            med_explanations.append(MedicineExplanationItem(
                id=m.id or uuid.uuid4().hex[:8],
                medicine_name=m.medicine_name,
                dosage=m.dosage,
                frequency=m.frequency,
                explanation=f"{m.medicine_name} {m.dosage or ''} ({m.frequency or ''}). {prefixes['med_note']}",
                page_number=m.page_number,
                source_text=m.source_text,
                confidence=m.confidence
            ))

        explicit_findings = [f.text for f in structured_document.findings]
        uncertain_notes = [f"{u.field} (Page {u.page_number}): {u.reason}" for u in structured_document.uncertain_items]
        now_str = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

        return AIExplanationResult(
            document_id=structured_document.document_id,
            language=lang,
            provider_name="LocalSafeAIProvider",
            document_summary=doc_summary,
            test_explanations=test_explanations,
            abnormal_or_flagged_items=flagged_items,
            medicine_information=med_explanations,
            important_document_findings=explicit_findings,
            uncertain_information=uncertain_notes,
            doctor_review_recommended=True,
            disclaimer=prefixes["disclaimer"],
            generated_at=now_str
        )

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
        lang = target_language if target_language in EXPLANATION_PREFIXES else "en"
        prefixes = EXPLANATION_PREFIXES[lang]
        last_msg = messages[-1].content if messages else "Summary request"

        resp_text = f"{prefixes['chat_prefix']}\n\n"
        if context:
            resp_text += f"{context}\n\n"
        else:
            resp_text += f"No structured records found matching query: '{last_msg}'.\n\n"

        resp_text += "Please consult your healthcare provider to discuss any questions or medical symptoms."

        now_str = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

        return AIChatResponse(
            response_text=resp_text,
            sources_used=sources_used or [],
            uncertain_information=uncertain_information or [],
            provider_used="LocalSafeAIProvider",
            is_fallback=True,
            language=lang,
            disclaimer=prefixes["disclaimer"],
            generated_at=now_str
        )
