/**
 * Family Health App - Core Medical Data Schema & Types
 * Foundation for multi-page document processing, extraction, uncertainty marking, and source traceability.
 */

export type DocumentType =
  | 'Blood Test'
  | 'X-Ray / Imaging'
  | 'Prescription'
  | 'ECG / Cardiology'
  | 'Lab Result'
  | 'Discharge Summary'
  | 'Medical Bill'
  | 'General'

export type ProcessingStatus =
  | 'uploaded'
  | 'queued'
  | 'processing'
  | 'ocr_processing'
  | 'extracting_data'
  | 'completed'
  | 'partially_completed'
  | 'failed'
  | 'uncertain'
  | 'requires_review'

export type AbnormalFlag = 'Normal' | 'High' | 'Low' | 'Abnormal' | 'Critical'

export type UncertaintyReason =
  | 'Blurry Image'
  | 'Unclear Handwriting'
  | 'Ambiguous Unit'
  | 'Missing Page'
  | 'Low Confidence OCR'
  | 'Incomplete Entry'

// Source Traceability Metadata
export interface SourceTrace {
  pageNumber: number
  sourceText?: string
  confidence?: number // 0.0 to 1.0 (e.g. 0.95 = 95%)
}

// B. Patient Information Extracted
export interface PatientInformation {
  patientName: string | null
  age: number | null
  sex: 'Male' | 'Female' | 'Other' | null
  dateOfBirth?: string | null
  patientId?: string | null
  hospitalName?: string | null
  doctorName?: string | null
}

// C. Test Items with Page Traceability
export interface MedicalTestItem extends SourceTrace {
  id: string
  testName: string
  value: string
  unit: string | null
  referenceRange: string | null
  abnormalFlag: AbnormalFlag
  testDate?: string | null
}

// D. Medicines Extracted
export interface PrescribedMedicine extends SourceTrace {
  id: string
  medicineName: string
  genericName?: string | null
  dosage: string | null
  frequency: string | null
  duration: string | null
  instructions: string | null
  prescribedBy?: string | null
}

// E. Clinical Findings Extracted
export interface ClinicalFinding extends SourceTrace {
  id: string
  text: string
  category: 'Observation' | 'Diagnosis' | 'Recommendation' | 'Pre-Op Note' | 'General'
  isCritical?: boolean
}

// F. Uncertain Information Items (Explicitly marked, never guessed)
export interface UncertainInformationItem {
  id: string
  field: string
  value: string | null
  reason: UncertaintyReason
  pageNumber: number
  confidence: number
  rawSnippet?: string
}

// G. AI-Generated Patient Explanation (Separate from Raw Extracted Data)
export interface AIExplanation {
  summary: string
  keyTakeaways: string[]
  questionsForDoctor: string[]
  language: string
  generatedAt: string
}

// A. Complete Extracted Medical Document Representation
export interface ExtractedMedicalRecord {
  // A. Medical Document Metadata
  id: string
  memberId: string
  fileName: string
  fileType: 'pdf' | 'png' | 'jpeg' | 'jpg'
  fileUrl?: string
  uploadedAt: string
  documentDate: string | null
  documentType: DocumentType
  pageCount: number
  detectedLanguage: string
  processingStatus: ProcessingStatus
  processingError?: string | null

  // 1. Raw Extracted Document Data (Structured & Traceable)
  patientInfo: PatientInformation
  tests: MedicalTestItem[]
  medicines: PrescribedMedicine[]
  vitals?: Array<{
    id: string
    vitalName: string
    value: string
    unit: string | null
    pageNumber: number
    sourceText?: string
    confidence?: number
  }>
  findings: ClinicalFinding[]
  ocrPages?: Array<{
    pageNumber: number
    rawText: string
    confidence: number
    status: string
    detectedLanguage: string
  }>

  // 2. AI-Generated Explanation (Distinct Layer)
  aiExplanation?: AIExplanation | null

  // 3. Uncertain or Unreadable Information (Explicitly Flagged)
  uncertainItems: UncertainInformationItem[]

  // Doctor Review Recommendation
  requiresDoctorReview: boolean
  safetyDisclaimer: string
}
