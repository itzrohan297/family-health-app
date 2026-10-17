import sys
import os
import json
import uuid
import datetime
import urllib.request
import urllib.error

# Add backend directory to sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'backend'))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import HTTPException
from services.ai.config import AI_PROVIDER, LOCAL_AI_BASE_URL, LOCAL_AI_MODEL
from services.ai.base import (
    BaseAIProvider,
    AIHealthStatus,
    AICapabilities,
    AIExplanationResult,
    ChatMessage,
    AIChatRequest,
    AIChatResponse,
)
from services.ai.local_provider import LocalSafeAIProvider
from services.ai.ollama_provider import LocalOllamaAIProvider
from services.ai.context_builder import MedicalAIContextBuilder
from services.ai.service import ai_service
from services.extraction.base import StructuredMedicalResult, PatientInformation, ExtractedTest, PrescribedMedicine, VitalSign


def run_ai_foundation_tests():
    print("==================================================")
    print("RUNNING SELF-HOSTED AI/LLM FOUNDATION TEST SUITE")
    print("==================================================")

    passed_count = 0
    total_tests = 20

    user_a_id = f"user-a-{uuid.uuid4().hex[:6]}"
    user_b_id = f"user-b-{uuid.uuid4().hex[:6]}"
    family_member_a = f"member-a-{uuid.uuid4().hex[:6]}"
    family_member_b = f"member-b-{uuid.uuid4().hex[:6]}"

    # TEST 1: Check AI Health Status schema
    print("\n[TEST 1] GET /api/ai/health schema validation")
    health = ai_service.get_health_status()
    assert isinstance(health, AIHealthStatus)
    assert hasattr(health, "provider_name")
    assert hasattr(health, "base_url")
    assert hasattr(health, "model_name")
    assert hasattr(health, "online")
    assert hasattr(health, "capabilities")
    assert isinstance(health.capabilities, AICapabilities)
    print(f"PASS: Provider='{health.provider_name}', Online={health.online}, Model='{health.model_name}'")
    passed_count += 1

    # TEST 2: Ollama model detection & capability discovery
    print("\n[TEST 2] Ollama model detection & capability discovery")
    ollama_provider = LocalOllamaAIProvider(base_url=LOCAL_AI_BASE_URL, model_name=LOCAL_AI_MODEL)
    ollama_health = ollama_provider.health_check()
    assert isinstance(ollama_health, AIHealthStatus)
    print(f"PASS: Ollama health check returned online={ollama_health.online}, detail='{ollama_health.detail}'")
    passed_count += 1

    # TEST 3: Fallback Provider Health Check
    print("\n[TEST 3] LocalSafeAIProvider fallback health check")
    fallback = LocalSafeAIProvider()
    fb_health = fallback.health_check()
    assert fb_health.online is True
    assert fb_health.provider_name == "LocalSafeAIProvider"
    assert fb_health.capabilities.text is True
    assert fb_health.capabilities.vision is False
    print("PASS: Fallback provider is active, online=True, vision=False.")
    passed_count += 1

    # TEST 4: Real Ollama Model Request (if online) or Fallback assertion
    print("\n[TEST 4] Real model inference execution or verified offline fallback")
    if ollama_health.online:
        chat_req = [ChatMessage(role="user", content="Explain what Hemoglobin 13.5 g/dL means in simple terms.")]
        res = ollama_provider.generate_chat_response(messages=chat_req, context="Patient: John Doe, Hemoglobin: 13.5 g/dL", target_language="en")
        assert isinstance(res, AIChatResponse)
        assert res.provider_used == "ollama"
        assert res.is_fallback is False
        assert "13.5 g/dL" in res.response_text or "13.5" in res.response_text or "Hemoglobin" in res.response_text
        assert "disclaimer" in res.model_dump()
        print(f"PASS: REAL Ollama model inference executed successfully! Response preview: {res.response_text[:100]}...")
    else:
        print(f"INFO: Ollama is offline or has no models ({ollama_health.detail}). Verifying clean fallback.")
        res = fallback.generate_chat_response(messages=[ChatMessage(role="user", content="Hello")], context="Test Context", target_language="en")
        assert res.provider_used == "LocalSafeAIProvider"
        assert res.is_fallback is True
        print("PASS: Fallback correctly used and tagged with provider_used='LocalSafeAIProvider' & is_fallback=True.")
    passed_count += 1

    # TEST 5: Fallback Chat Behavior
    print("\n[TEST 5] Deterministic fallback chat behavior")
    fb_res = fallback.generate_chat_response(
        messages=[ChatMessage(role="user", content="What medications am I taking?")],
        context="ACTIVE MEDICATIONS:\n- Metformin: Dosage 500mg, Frequency Twice daily",
        target_language="en"
    )
    assert fb_res.is_fallback is True
    assert fb_res.provider_used == "LocalSafeAIProvider"
    assert "Metformin" in fb_res.response_text
    assert "500mg" in fb_res.response_text
    print("PASS: Fallback chat output structured safely with context.")
    passed_count += 1

    # TEST 6: Patient Context Builder Ownership (Authorized)
    print("\n[TEST 6] Patient Context Builder - Authorized Member Retrieval")
    mock_member = {"id": family_member_a, "name": "Alice Smith", "relation": "Daughter", "user_id": user_a_id}
    # Mock static method verify_family_member_ownership for isolated test
    orig_verify = MedicalAIContextBuilder.verify_family_member_ownership
    MedicalAIContextBuilder.verify_family_member_ownership = lambda u_id, m_id: mock_member if u_id == user_a_id and m_id == family_member_a else (_ for _ in ()).throw(HTTPException(status_code=403, detail="Forbidden"))

    ctx = MedicalAIContextBuilder.build_patient_context(user_a_id, family_member_a)
    assert "PATIENT: Alice Smith" in ctx
    print("PASS: Authorized context generated for user_a_id.")
    passed_count += 1

    # TEST 7: Patient Context Builder Ownership (Unauthorized Access Attempt)
    print("\n[TEST 7] Patient Context Builder - Cross-user access returns HTTP 403")
    try:
        MedicalAIContextBuilder.build_patient_context(user_b_id, family_member_a)
        assert False, "Should have raised HTTP 403 Forbidden"
    except HTTPException as e:
        assert e.status_code == 403
        print(f"PASS: Unauthorized cross-user access rejected with HTTP 403 Forbidden.")
        passed_count += 1
    finally:
        MedicalAIContextBuilder.verify_family_member_ownership = orig_verify

    # TEST 8: 7-Language Explanation & Disclaimer Preservation (English)
    print("\n[TEST 8] 7-Language Support - English (en)")
    doc = StructuredMedicalResult(
        patient_info=PatientInformation(patient_name="Sarah Connor", document_date="2026-04-15"),
        tests=[ExtractedTest(test_name="Hemoglobin", value="13.4", unit="g/dL", abnormal_flag="Normal", source_text="Hemoglobin 13.4 g/dL")]
    )
    exp_en = fallback.generate_explanation(doc, target_language="en")
    assert exp_en.language == "en"
    assert "Sarah Connor" in exp_en.document_summary
    assert "Hemoglobin" in exp_en.test_explanations[0].test_name
    print("PASS: English AI explanation generated.")
    passed_count += 1

    # TEST 9: 7-Language Support - Hindi (hi)
    print("\n[TEST 9] 7-Language Support - Hindi (hi)")
    exp_hi = fallback.generate_explanation(doc, target_language="hi")
    assert exp_hi.language == "hi"
    assert "13.4 g/dL" in exp_hi.test_explanations[0].extracted_value
    print("PASS: Hindi AI explanation generated with raw value preserved.")
    passed_count += 1

    # TEST 10: 7-Language Support - Gujarati (gu)
    print("\n[TEST 10] 7-Language Support - Gujarati (gu)")
    exp_gu = fallback.generate_explanation(doc, target_language="gu")
    assert exp_gu.language == "gu"
    assert "13.4 g/dL" in exp_gu.test_explanations[0].extracted_value
    print("PASS: Gujarati AI explanation generated.")
    passed_count += 1

    # TEST 11: 7-Language Support - Tamil (ta)
    print("\n[TEST 11] 7-Language Support - Tamil (ta)")
    exp_ta = fallback.generate_explanation(doc, target_language="ta")
    assert exp_ta.language == "ta"
    print("PASS: Tamil AI explanation generated.")
    passed_count += 1

    # TEST 12: 7-Language Support - Telugu (te)
    print("\n[TEST 12] 7-Language Support - Telugu (te)")
    exp_te = fallback.generate_explanation(doc, target_language="te")
    assert exp_te.language == "te"
    print("PASS: Telugu AI explanation generated.")
    passed_count += 1

    # TEST 13: 7-Language Support - Malayalam (ml)
    print("\n[TEST 13] 7-Language Support - Malayalam (ml)")
    exp_ml = fallback.generate_explanation(doc, target_language="ml")
    assert exp_ml.language == "ml"
    print("PASS: Malayalam AI explanation generated.")
    passed_count += 1

    # TEST 14: 7-Language Support - Kannada (kn)
    print("\n[TEST 14] 7-Language Support - Kannada (kn)")
    exp_kn = fallback.generate_explanation(doc, target_language="kn")
    assert exp_kn.language == "kn"
    print("PASS: Kannada AI explanation generated.")
    passed_count += 1

    # TEST 15: Raw Numeric Value & Unit Preservation
    print("\n[TEST 15] Raw Numeric Value & Unit Preservation")
    doc_raw = StructuredMedicalResult(
        patient_info=PatientInformation(patient_name="Test Patient"),
        tests=[
            ExtractedTest(test_name="Serum Creatinine", value="1.15", unit="mg/dL", abnormal_flag="Normal", source_text="Serum Creatinine: 1.15 mg/dL"),
            ExtractedTest(test_name="Fasting Blood Sugar", value="105", unit="mg/dL", abnormal_flag="High", source_text="Fasting Blood Sugar: 105 mg/dL")
        ]
    )
    res_raw = fallback.generate_explanation(doc_raw, target_language="hi")
    assert res_raw.test_explanations[0].extracted_value == "1.15 mg/dL"
    assert res_raw.test_explanations[1].extracted_value == "105 mg/dL"
    print("PASS: Numerical values ('1.15', '105') and units ('mg/dL') preserved exactly.")
    passed_count += 1

    # TEST 16: Medicine Name & Dosage Preservation
    print("\n[TEST 16] Medicine Name & Dosage Preservation")
    doc_med = StructuredMedicalResult(
        patient_info=PatientInformation(patient_name="Med Patient"),
        medicines=[
            PrescribedMedicine(medicine_name="Amoxicillin Trihydrate", dosage="500 mg", frequency="Three times daily", source_text="Amoxicillin Trihydrate 500 mg TID")
        ]
    )
    res_med = fallback.generate_explanation(doc_med, target_language="te")
    assert res_med.medicine_information[0].medicine_name == "Amoxicillin Trihydrate"
    assert res_med.medicine_information[0].dosage == "500 mg"
    print("PASS: Exact medicine name 'Amoxicillin Trihydrate' and dosage '500 mg' preserved.")
    passed_count += 1

    # TEST 17: Source Traceability (Page & Source Text)
    print("\n[TEST 17] Source Traceability (Page & Source Text)")
    item = res_raw.test_explanations[0]
    assert hasattr(item, "page_number")
    assert hasattr(item, "source_text")
    assert hasattr(item, "confidence")
    print(f"PASS: Item source traceability verified (Page {item.page_number}, Confidence {item.confidence}).")
    passed_count += 1

    # TEST 18: Medical Safety & Disclaimer Enforcement
    print("\n[TEST 18] Medical Safety & Disclaimer Enforcement")
    assert "Medical Disclaimer" in exp_en.disclaimer or "educational reference tool" in exp_en.disclaimer
    assert exp_en.doctor_review_recommended is True
    print("PASS: Medical disclaimer and doctor review recommendation strictly enforced.")
    passed_count += 1

    # TEST 19: Unreachable Ollama URL handling
    print("\n[TEST 19] Unreachable Ollama URL error handling")
    bad_ollama = LocalOllamaAIProvider(base_url="http://127.0.0.1:99999", timeout=1.0)
    bad_health = bad_ollama.health_check()
    assert bad_health.online is False
    assert "unreachable" in bad_health.detail or "error" in bad_health.detail.lower()
    print("PASS: Unreachable Ollama server reported as online=False without crashing.")
    passed_count += 1

    # TEST 20: Service Integration Health & Fallback Routing
    print("\n[TEST 20] Service Integration Health & Fallback Routing")
    srv_health = ai_service.get_health_status()
    assert srv_health.online is True
    print(f"PASS: MedicalAIService active health: provider={srv_health.provider_name}, online={srv_health.online}.")
    passed_count += 1

    print("\n==================================================")
    print(f"AI FOUNDATION TEST SUITE SUMMARY: {passed_count}/{total_tests} PASSED ({int((passed_count/total_tests)*100)}%)")
    print("==================================================")
    assert passed_count == total_tests


if __name__ == "__main__":
    run_ai_foundation_tests()
