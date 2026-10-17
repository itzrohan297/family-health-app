import re
import uuid
from typing import List, Tuple, Optional, Dict, Any

from services.ocr.base import OCRDocumentResult, OCRPageResult
from services.extraction.base import (
    BaseExtractionProvider,
    StructuredMedicalResult,
    PatientInformation,
    ExtractedTest,
    PrescribedMedicine,
    VitalSign,
    ImportantFinding,
    AllergyItem,
    FollowupInstruction,
    UncertainInformation,
)

# Recognized Medical Units
MEDICAL_UNITS = [
    r'g/dL', r'mg/dL', r'g/l', r'mg/l', r'/uL', r'/µL', r'/mm3', r'cells/cu\.mm',
    r'mmol/L', r'uIU/mL', r'pg/mL', r'ng/mL', r'IU/L', r'U/L', r'%', r'mmHg', r'bpm',
    r'°F', r'°C', r'kg/m²', r'kg/m2', r'kg', r'cm', r'mEq/L'
]
UNITS_REGEX = r'(?:' + '|'.join([u.replace('.', r'\.').replace('/', r'/') for u in MEDICAL_UNITS]) + r')'

# Canonical Laboratory Test Name Matchers
COMMON_TEST_PATTERNS = [
    (r'\bhemoglobin\b|\bhb\b', 'Hemoglobin'),
    (r'fasting\s+blood\s+sugar|fasting\s+glucose|\bfbs\b', 'Fasting Blood Sugar'),
    (r'post\s+prandial\s+blood\s+sugar|\bppbs\b', 'Post Prandial Blood Sugar'),
    (r'random\s+blood\s+sugar|\brbs\b', 'Random Blood Sugar'),
    (r'serum\s+creatinine|\bcreatinine\b', 'Serum Creatinine'),
    (r'platelet\s+count|\bplatelets\b', 'Platelet Count'),
    (r'total\s+cholesterol|\bcholesterol\b', 'Total Cholesterol'),
    (r'hdl\s+cholesterol|\bhdl\b', 'HDL Cholesterol'),
    (r'ldl\s+cholesterol|\bldl\b', 'LDL Cholesterol'),
    (r'triglycerides|\btriglyceride\b', 'Triglycerides'),
    (r'wbc\s+count|white\s+blood\s+cell|\bwbc\b', 'WBC Count'),
    (r'rbc\s+count|red\s+blood\s+cell|\brbc\b', 'RBC Count'),
    (r'\bhba1c\b|glycated\s+hemoglobin', 'HbA1c'),
    (r'vitamin\s+b12', 'Vitamin B12'),
    (r'vitamin\s+d3?|25-hydroxy\s+vitamin\s+d', 'Vitamin D3'),
    (r'\btsh\b|thyroid\s+stimulating\s+hormone', 'TSH (Thyroid)'),
    (r'blood\s+urea\s+nitrogen|\bbun\b', 'Blood Urea Nitrogen (BUN)'),
    (r'serum\s+uric\s+acid|uric\s+acid', 'Serum Uric Acid'),
    (r'\balt\b|\bsgpt\b', 'SGPT (ALT)'),
    (r'\bast\b|\bsgot\b', 'SGOT (AST)'),
    (r'alkaline\s+phosphatase|\balp\b', 'Alkaline Phosphatase (ALP)'),
    (r'total\s+bilirubin|bilirubin', 'Total Bilirubin'),
]

# Medicine Prefixes and Forms
MEDICINE_PREFIXES = [
    r'tab\.?', r'tablet\.?', r'cap\.?', r'capsule\.?', r'syr\.?', r'syrup\.?',
    r'inj\.?', r'injection\.?', r'oint\.?', r'ointment\.?', r'drops?', r'cream', r'lotion'
]


class RegexMedicalExtractionProvider(BaseExtractionProvider):
    """
    Deterministic Local Medical Extraction Provider.
    Extracts structured medical entities from multi-page OCR raw text with 100% source
    traceability, uncertainty detection, and strict validation without external APIs.
    """

    def extract_medical_data(self, ocr_result: OCRDocumentResult) -> StructuredMedicalResult:
        patient_info = PatientInformation()
        tests: List[ExtractedTest] = []
        medicines: List[PrescribedMedicine] = []
        vitals: List[VitalSign] = []
        diagnoses: List[ImportantFinding] = []
        findings: List[ImportantFinding] = []
        allergies: List[AllergyItem] = []
        followup_instructions: List[FollowupInstruction] = []
        uncertain_items: List[UncertainInformation] = []

        source_pages: List[int] = []
        total_pages = ocr_result.total_pages
        has_failed_page = False
        all_confidences: List[float] = []

        for page in ocr_result.pages:
            p_num = page.page_number
            p_text = page.raw_text or ""
            p_conf = page.confidence
            source_pages.append(p_num)
            all_confidences.append(p_conf)

            if page.status == "failed" or not p_text.strip():
                has_failed_page = True
                uncertain_items.append(UncertainInformation(
                    id=uuid.uuid4().hex[:8],
                    field=f"Page {p_num} Text",
                    reason="Unreadable page or OCR text missing",
                    raw_snippet=page.error or "Empty page content",
                    page_number=p_num,
                    confidence=0.0
                ))
                continue

            lines = [line.strip() for line in p_text.split('\n') if line.strip()]

            for line in lines:
                lower_line = line.lower()

                # 1. Check for Explicitly Uncertain / Unclear lines (e.g. "Vitamin B12: unclear")
                if any(kw in lower_line for kw in ["unclear", "unreadable", "ambiguous", "blurry", "??"]):
                    field_match = re.split(r'[:\-]', line)
                    field_name = field_match[0].strip() if field_match else "Unclear Section"
                    uncertain_items.append(UncertainInformation(
                        id=uuid.uuid4().hex[:8],
                        field=field_name,
                        reason="Value marked as unclear/unreadable in source text",
                        raw_snippet=line,
                        page_number=p_num,
                        confidence=min(p_conf, 0.45)
                    ))
                    continue

                # 2. Patient Demographics & Document Information
                if any(kw in lower_line for kw in ["patient name:", "patient:", "name:"]):
                    if not patient_info.patient_name:
                        match = re.search(r'(?:patient name|patient|name)\s*:\s*([^\n\r,]+)', line, re.IGNORECASE)
                        if match:
                            patient_info.patient_name = match.group(1).strip()

                if "age:" in lower_line or "yrs" in lower_line or "years" in lower_line:
                    if not patient_info.age:
                        match = re.search(r'(?:age)\s*:\s*(\d+\s*(?:yrs|years|y)?)', line, re.IGNORECASE)
                        if match:
                            patient_info.age = match.group(1).strip()

                if "gender:" in lower_line or "sex:" in lower_line:
                    if not patient_info.gender:
                        match = re.search(r'(?:gender|sex)\s*:\s*(male|female|other)', line, re.IGNORECASE)
                        if match:
                            patient_info.gender = match.group(1).capitalize()

                if "dob:" in lower_line or "date of birth:" in lower_line:
                    if not patient_info.date_of_birth:
                        match = re.search(r'(?:date of birth|dob)\s*:\s*([0-9\-\/\.\sA-Za-z]+)', line, re.IGNORECASE)
                        if match:
                            patient_info.date_of_birth = match.group(1).strip()

                if "patient id:" in lower_line or "uhid:" in lower_line or "mrn:" in lower_line:
                    if not patient_info.patient_id:
                        match = re.search(r'(?:patient id|uhid|mrn)\s*:\s*([A-Za-z0-9\-\/]+)', line, re.IGNORECASE)
                        if match:
                            patient_info.patient_id = match.group(1).strip()

                if any(kw in lower_line for kw in ["date:", "report date:", "dated:"]):
                    if not patient_info.document_date:
                        match = re.search(r'(?:report date|date|dated)\s*:\s*([0-9\-\/\.\sA-Za-z]+)', line, re.IGNORECASE)
                        if match:
                            patient_info.document_date = match.group(1).strip()

                if "collection date:" in lower_line or "sample date:" in lower_line:
                    if not patient_info.collection_date:
                        match = re.search(r'(?:collection date|sample date)\s*:\s*([0-9\-\/\.\sA-Za-z]+)', line, re.IGNORECASE)
                        if match:
                            patient_info.collection_date = match.group(1).strip()

                if any(kw in lower_line for kw in ["doctor:", "dr.", "prescribed by:"]):
                    if not patient_info.doctor_name:
                        match = re.search(r'(?:doctor|dr\.|prescribed by)\s*:\s*([^\n\r,]+)', line, re.IGNORECASE)
                        if match:
                            patient_info.doctor_name = match.group(1).strip()

                if any(kw in lower_line for kw in ["clinic:", "hospital:", "lab:", "laboratory:"]):
                    if not patient_info.hospital_name:
                        match = re.search(r'(?:clinic|hospital|laboratory|lab)\s*:\s*([^\n\r,]+)', line, re.IGNORECASE)
                        if match:
                            patient_info.hospital_name = match.group(1).strip()

                # 3. Vitals Extraction (Blood Pressure, Heart Rate, SpO2, Temp, Weight, BMI)
                if "blood pressure" in lower_line or "bp:" in lower_line:
                    match = re.search(r'(?:blood pressure|bp)\s*:\s*(\d{2,3}/\d{2,3})\s*(mmhg)?', line, re.IGNORECASE)
                    if match:
                        vitals.append(VitalSign(
                            id=uuid.uuid4().hex[:8],
                            vital_name="Blood Pressure",
                            value=match.group(1),
                            unit="mmHg",
                            page_number=p_num,
                            source_text=line,
                            confidence=p_conf
                        ))
                        continue

                if "heart rate" in lower_line or "pulse" in lower_line:
                    match = re.search(r'(?:heart rate|pulse)\s*:\s*(\d{2,3})\s*(bpm)?', line, re.IGNORECASE)
                    if match:
                        vitals.append(VitalSign(
                            id=uuid.uuid4().hex[:8],
                            vital_name="Heart Rate",
                            value=match.group(1),
                            unit="bpm",
                            page_number=p_num,
                            source_text=line,
                            confidence=p_conf
                        ))
                        continue

                if "spo2" in lower_line or "oxygen saturation" in lower_line:
                    match = re.search(r'(?:spo2|oxygen saturation)\s*:\s*(\d{2,3})\s*(%)?', line, re.IGNORECASE)
                    if match:
                        vitals.append(VitalSign(
                            id=uuid.uuid4().hex[:8],
                            vital_name="SpO2",
                            value=match.group(1),
                            unit="%",
                            page_number=p_num,
                            source_text=line,
                            confidence=p_conf
                        ))
                        continue

                # 4. Laboratory Tests Extraction
                extracted_test_flag = False
                for pattern, test_canonical in COMMON_TEST_PATTERNS:
                    if re.search(pattern, lower_line):
                        val_match = re.search(r':\s*([\d\.]+)\s*([a-zA-Z%/µuIU\.\/]+)?(?:\s*\(([^)]+)\))?', line)
                        if val_match:
                            val_str = val_match.group(1)
                            unit_str = val_match.group(2)
                            ref_str = val_match.group(3)

                            abnormal_flag = "Normal"
                            if "high" in lower_line:
                                abnormal_flag = "High"
                            elif "low" in lower_line:
                                abnormal_flag = "Low"
                            elif "critical" in lower_line:
                                abnormal_flag = "Critical"
                            elif "abnormal" in lower_line:
                                abnormal_flag = "Abnormal"

                            tests.append(ExtractedTest(
                                id=uuid.uuid4().hex[:8],
                                test_name=test_canonical,
                                value=val_str,
                                unit=unit_str,
                                reference_range=ref_str,
                                abnormal_flag=abnormal_flag,
                                page_number=p_num,
                                source_text=line,
                                confidence=p_conf,
                                is_uncertain=False
                            ))
                            extracted_test_flag = True
                            break

                if extracted_test_flag:
                    continue

                # Generic test pattern fallback: "Test Name: 12.5 g/dL (12.0-15.5)"
                generic_test_match = re.search(r'^([A-Za-z0-9\s\-\(\)]+)\s*:\s*([\d\.]+)\s*([a-zA-Z%/µuIU\.\/]+)?(?:\s*\(([^)]+)\))?', line)
                if generic_test_match and not any(kw in lower_line for kw in ["patient", "doctor", "hospital", "clinic", "date", "age", "gender"]):
                    g_name = generic_test_match.group(1).strip()
                    g_val = generic_test_match.group(2)
                    g_unit = generic_test_match.group(3)
                    g_ref = generic_test_match.group(4)
                    if len(g_name) >= 3 and len(g_name) <= 40:
                        tests.append(ExtractedTest(
                            id=uuid.uuid4().hex[:8],
                            test_name=g_name,
                            value=g_val,
                            unit=g_unit,
                            reference_range=g_ref,
                            abnormal_flag="Normal",
                            page_number=p_num,
                            source_text=line,
                            confidence=p_conf
                        ))
                        continue

                # 5. Prescribed Medicines Extraction
                if any(re.search(r'\b' + p + r'\b', lower_line) for p in MEDICINE_PREFIXES) or "rx:" in lower_line or "medication:" in lower_line:
                    med_match = re.search(r'(?:tab|tablet|cap|capsule|syr|syrup|inj|injection|rx|medication)\.?\s*([A-Za-z0-9\s]+?)\s+(\d+\s*mg|\d+\s*ml|\d+\s*mcg)?\s*(once daily|twice daily|thrice daily|at bedtime|daily|1-0-1|1-1-1|1-0-0|0-0-1)?(?:\s*for\s*(\d+\s*days?|\d+\s*weeks?))?', line, re.IGNORECASE)
                    if med_match:
                        med_name = med_match.group(1).strip()
                        dosage_str = med_match.group(2)
                        freq_str = med_match.group(3)
                        dur_str = med_match.group(4)

                        form_str = "Tablet"
                        if "cap" in lower_line:
                            form_str = "Capsule"
                        elif "syr" in lower_line:
                            form_str = "Syrup"
                        elif "inj" in lower_line:
                            form_str = "Injection"

                        medicines.append(PrescribedMedicine(
                            id=uuid.uuid4().hex[:8],
                            medicine_name=med_name or line,
                            strength=dosage_str,
                            dosage=dosage_str,
                            form=form_str,
                            frequency=freq_str,
                            duration=dur_str,
                            page_number=p_num,
                            source_text=line,
                            confidence=p_conf
                        ))
                        continue

                # 6. Diagnoses & Findings (ONLY if explicitly documented)
                if any(kw in lower_line for kw in ["diagnosis:", "impression:", "finding:", "clinical diagnosis:"]):
                    match = re.search(r'(?:clinical diagnosis|diagnosis|impression|finding)\s*:\s*([^\n\r]+)', line, re.IGNORECASE)
                    if match:
                        diag_text = match.group(1).strip()
                        diagnoses.append(ImportantFinding(
                            id=uuid.uuid4().hex[:8],
                            text=diag_text,
                            page_number=p_num,
                            source_text=line,
                            confidence=p_conf
                        ))
                        findings.append(ImportantFinding(
                            id=uuid.uuid4().hex[:8],
                            text=diag_text,
                            page_number=p_num,
                            source_text=line,
                            confidence=p_conf
                        ))
                        continue

                # 7. Allergies Extraction (ONLY if explicitly stated)
                if "allergy:" in lower_line or "allergic to:" in lower_line:
                    match = re.search(r'(?:allergic to|allergy)\s*:\s*([^\n\r]+)', line, re.IGNORECASE)
                    if match:
                        allergies.append(AllergyItem(
                            id=uuid.uuid4().hex[:8],
                            allergen=match.group(1).strip(),
                            page_number=p_num,
                            source_text=line,
                            confidence=p_conf
                        ))
                        continue

                # 8. Follow-up Instructions (ONLY if explicitly stated)
                if any(kw in lower_line for kw in ["follow up:", "review in:", "next visit:"]):
                    match = re.search(r'(?:follow up|review in|next visit)\s*:\s*([^\n\r]+)', line, re.IGNORECASE)
                    if match:
                        followup_instructions.append(FollowupInstruction(
                            id=uuid.uuid4().hex[:8],
                            instruction=match.group(1).strip(),
                            page_number=p_num,
                            source_text=line,
                            confidence=p_conf
                        ))
                        continue

        # Extraction status & confidence computation
        overall_status = "completed"
        if has_failed_page and (tests or vitals or medicines or diagnoses):
            overall_status = "partially_completed"
        elif has_failed_page and not tests and not vitals and not medicines:
            overall_status = "failed"
        elif uncertain_items:
            overall_status = "requires_review"

        avg_extraction_conf = round(sum(all_confidences) / len(all_confidences), 2) if all_confidences else 1.0

        summary_parts = []
        if patient_info.patient_name:
            summary_parts.append(f"Patient: {patient_info.patient_name}")
        summary_parts.append(f"Extracted {len(tests)} test(s), {len(vitals)} vital(s), {len(medicines)} medicine(s), {len(diagnoses)} diagnosis/finding(s).")
        if uncertain_items:
            summary_parts.append(f"{len(uncertain_items)} uncertain item(s) flagged for review.")

        return StructuredMedicalResult(
            document_id=ocr_result.document_id,
            report_id=ocr_result.document_id,
            document_type="Lab Result" if tests else ("Prescription" if medicines else "Medical Report"),
            detected_language=ocr_result.detected_language,
            summary=" • ".join(summary_parts),
            extraction_status=overall_status,
            patient_info=patient_info,
            tests=tests,
            medicines=medicines,
            vitals=vitals,
            diagnoses=diagnoses,
            findings=findings,
            allergies=allergies,
            followup_instructions=followup_instructions,
            uncertain_items=uncertain_items,
            requires_review=len(uncertain_items) > 0,
            extraction_confidence=avg_extraction_conf,
            source_pages=source_pages
        )
