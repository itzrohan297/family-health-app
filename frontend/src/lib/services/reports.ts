import { supabase } from '@/lib/supabase'
import { MedicalReport } from '@/lib/mock-data'
import { ExtractedMedicalRecord, DocumentType } from '@/lib/types/medical'

export interface DbHealthReport {
  id: string
  member_id: string
  report_type: string | null
  file_url: string | null
  file_name: string | null
  report_date: string | null
  hospital_name: string | null
  doctor_name: string | null
  raw_text: string | null
  ai_summary: string | Record<string, unknown> | null
  extracted_data?: Record<string, unknown> | null
  processing_status?: string | null
  created_at: string
}

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
]

const ALLOWED_EXTENSIONS = ['pdf', 'png', 'jpeg', 'jpg']
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10MB Bucket Limit

export function mapDbReportToUi(db: DbHealthReport, memberName = 'Family Member'): MedicalReport {
  const categoryStr = db.report_type || 'General'
  const category: MedicalReport['category'] = [
    'Blood Test',
    'X-Ray / Imaging',
    'Prescription',
    'ECG / Cardiology',
    'Lab Result',
    'General',
  ].includes(categoryStr)
    ? (categoryStr as MedicalReport['category'])
    : 'General'

  const formattedDate = db.created_at
    ? new Date(db.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Recently'

  let summaryText = 'OCR & AI processing pending for this uploaded document.'
  let reportStatus: MedicalReport['status'] = 'Normal'

  // Safely extract string summary from object or json
  let parsedAi: Record<string, unknown> | null = null
  if (typeof db.ai_summary === 'string') {
    try {
      parsedAi = JSON.parse(db.ai_summary)
    } catch {
      summaryText = db.ai_summary
    }
  } else if (db.ai_summary && typeof db.ai_summary === 'object') {
    parsedAi = db.ai_summary as Record<string, unknown>
  } else if (db.extracted_data && typeof db.extracted_data === 'object') {
    parsedAi = db.extracted_data as Record<string, unknown>
  }

  if (parsedAi && typeof parsedAi === 'object') {
    if (typeof parsedAi.summary === 'string' && parsedAi.summary.trim()) {
      summaryText = parsedAi.summary.trim()
    } else if (typeof parsedAi.ai_explanation === 'string' && (parsedAi.ai_explanation as string).trim()) {
      summaryText = (parsedAi.ai_explanation as string).trim()
    }

    // Determine status from tests and abnormal flags
    const tests = Array.isArray(parsedAi.tests) ? parsedAi.tests : []
    const hasCritical = tests.some((t: Record<string, unknown>) => t?.abnormal_flag === 'CRITICAL')
    const hasAbnormal = tests.some((t: Record<string, unknown>) => t?.abnormal_flag && t.abnormal_flag !== 'NORMAL')
    if (hasCritical) {
      reportStatus = 'Critical'
    } else if (hasAbnormal || parsedAi.requires_review) {
      reportStatus = 'Attention Required'
    } else {
      reportStatus = 'Normal'
    }
  }

  return {
    id: db.id,
    title: db.file_name || 'Medical Document',
    category,
    memberId: db.member_id,
    memberName: memberName,
    date: formattedDate,
    doctorName: db.doctor_name || undefined,
    hospitalName: db.hospital_name || undefined,
    status: reportStatus,
    aiSummary: summaryText,
    fileUrl: db.file_url || undefined,
  }
}

interface ExtractedPayload {
  patient_info?: {
    patient_name?: string
    age?: string
    gender?: string
    date_of_birth?: string
    patient_id?: string
    doctor_name?: string
    hospital_name?: string
    document_date?: string
  }
  tests?: Array<{
    id?: string
    test_name?: string
    value?: string
    unit?: string
    reference_range?: string
    abnormal_flag?: string
    page_number?: number
    source_text?: string
    confidence?: number
  }>
  medicines?: Array<{
    id?: string
    medicine_name?: string
    dosage?: string
    frequency?: string
    duration?: string
    instructions?: string
    page_number?: number
    source_text?: string
    confidence?: number
  }>
  vitals?: Array<{
    id?: string
    vital_name?: string
    value?: string
    unit?: string
    page_number?: number
    source_text?: string
    confidence?: number
  }>
  findings?: Array<{
    id?: string
    text?: string
    page_number?: number
    source_text?: string
    confidence?: number
  }>
  uncertain_items?: Array<{
    id?: string
    field?: string
    reason?: string
    page_number?: number
    raw_snippet?: string
  }>
  ai_explanation?: Record<string, unknown>
}

interface OcrPayload {
  total_pages?: number
  detected_language?: string
  pages?: Array<{
    page_number?: number
    raw_text?: string
    confidence?: number
    status?: string
    detected_language?: string
  }>
}

export function mapDbReportToExtractedRecord(
  db: DbHealthReport,
  memberName = 'Family Member',
  signedUrl?: string
): ExtractedMedicalRecord {
  const ext = (db.file_name?.split('.').pop()?.toLowerCase() || 'pdf') as
    | 'pdf'
    | 'png'
    | 'jpeg'
    | 'jpg'

  const validExt = ['pdf', 'png', 'jpeg', 'jpg'].includes(ext) ? ext : 'pdf'

  const dbStatus = db.processing_status || 'uploaded'
  const processingStatus = [
    'uploaded',
    'queued',
    'processing',
    'ocr_processing',
    'extracting_data',
    'completed',
    'partially_completed',
    'failed',
    'uncertain',
    'requires_review',
  ].includes(dbStatus)
    ? (dbStatus as ExtractedMedicalRecord['processingStatus'])
    : 'uploaded'

  let extractedData: ExtractedPayload | null = null
  if (typeof db.ai_summary === 'string') {
    try {
      extractedData = JSON.parse(db.ai_summary) as ExtractedPayload
    } catch {
      // Ignore non-JSON legacy summary
    }
  } else if (db.ai_summary && typeof db.ai_summary === 'object') {
    extractedData = db.ai_summary as ExtractedPayload
  }

  let ocrData: OcrPayload | null = null
  if (db.raw_text) {
    try {
      ocrData = JSON.parse(db.raw_text) as OcrPayload
    } catch {
      // Ignore non-JSON raw_text
    }
  }

  const pInfo = extractedData?.patient_info || {}
  const validSex = pInfo.gender && ['Male', 'Female', 'Other'].includes(pInfo.gender)
    ? (pInfo.gender as 'Male' | 'Female' | 'Other')
    : null

  const patientInfo = {
    patientName: pInfo.patient_name || memberName,
    age: pInfo.age ? parseInt(pInfo.age, 10) : null,
    sex: validSex,
    dateOfBirth: pInfo.date_of_birth || null,
    patientId: pInfo.patient_id || null,
    doctorName: pInfo.doctor_name || db.doctor_name || null,
    hospitalName: pInfo.hospital_name || db.hospital_name || null,
  }

  const tests = (extractedData?.tests || []).map((t) => ({
    id: t.id || Math.random().toString(),
    testName: t.test_name || 'Test',
    value: t.value || '',
    unit: t.unit || null,
    referenceRange: t.reference_range || null,
    abnormalFlag: (['Normal', 'High', 'Low', 'Abnormal', 'Critical'].includes(t.abnormal_flag || '')
      ? t.abnormal_flag
      : 'Normal') as ExtractedMedicalRecord['tests'][0]['abnormalFlag'],
    pageNumber: t.page_number || 1,
    sourceText: t.source_text || '',
    confidence: t.confidence || 0.95,
  }))

  const medicines = (extractedData?.medicines || []).map((m) => ({
    id: m.id || Math.random().toString(),
    medicineName: m.medicine_name || 'Medicine',
    dosage: m.dosage || null,
    frequency: m.frequency || null,
    duration: m.duration || null,
    instructions: m.instructions || null,
    pageNumber: m.page_number || 1,
    sourceText: m.source_text || '',
    confidence: m.confidence || 0.95,
  }))

  const vitals = (extractedData?.vitals || []).map((v) => ({
    id: v.id || Math.random().toString(),
    vitalName: v.vital_name || 'Vital',
    value: v.value || '',
    unit: v.unit || null,
    pageNumber: v.page_number || 1,
    sourceText: v.source_text || '',
    confidence: v.confidence || 0.95,
  }))

  const findings = (extractedData?.findings || []).map((f) => ({
    id: f.id || Math.random().toString(),
    text: f.text || '',
    category: 'Observation' as const,
    pageNumber: f.page_number || 1,
    sourceText: f.source_text || '',
    confidence: f.confidence || 0.95,
  }))

  const uncertainItems = (extractedData?.uncertain_items || []).map((u) => ({
    id: u.id || Math.random().toString(),
    field: u.field || 'Unclear Item',
    value: null,
    reason: (['Blurry Image', 'Unclear Handwriting', 'Ambiguous Unit', 'Missing Page', 'Low Confidence OCR', 'Incomplete Entry'].includes(u.reason || '')
      ? u.reason
      : 'Low Confidence OCR') as ExtractedMedicalRecord['uncertainItems'][0]['reason'],
    pageNumber: u.page_number || 1,
    confidence: 0.4,
    rawSnippet: u.raw_snippet || '',
  }))

  const pageCount = ocrData?.total_pages || (ocrData?.pages ? ocrData.pages.length : 1)
  const detectedLanguage = ocrData?.detected_language || 'en'
  const ocrPages = (ocrData?.pages || []).map((p) => ({
    pageNumber: p.page_number || 1,
    rawText: p.raw_text || '',
    confidence: p.confidence || 0.95,
    status: p.status || 'completed',
    detectedLanguage: p.detected_language || 'en',
  }))

  let aiExplanation: ExtractedMedicalRecord['aiExplanation'] = null
  const expRaw = extractedData?.ai_explanation as Record<string, unknown> | undefined
  if (expRaw) {
    const testExps = (expRaw.test_explanations as Array<Record<string, unknown>>) || []
    const keyTakeaways = testExps.map(
      (t) => `${String(t.test_name || '')}: ${String(t.extracted_value || '')} — ${String(t.explanation || '')}`
    )

    aiExplanation = {
      summary: String(expRaw.document_summary || 'Educational document explanation based on extracted parameters.'),
      keyTakeaways: keyTakeaways.length > 0 ? keyTakeaways : ['Educational explanation generated from document values.'],
      questionsForDoctor: [
        'Could you please review these lab metrics with me during my next visit?',
        'Do any of these results require specific lifestyle adjustments or follow-up tests?',
      ],
      language: String(expRaw.language || 'en'),
      generatedAt: String(expRaw.generated_at || 'Recently'),
    }
  }

  return {
    id: db.id,
    memberId: db.member_id,
    fileName: db.file_name || 'Medical Document',
    fileType: validExt,
    fileUrl: signedUrl || db.file_url || undefined,
    uploadedAt: db.created_at
      ? new Date(db.created_at).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : 'Recently',
    documentDate: db.report_date || pInfo.document_date || null,
    documentType: (db.report_type as DocumentType) || 'General',
    pageCount,
    detectedLanguage,
    processingStatus,
    processingError: null,

    patientInfo,
    tests,
    medicines,
    vitals,
    findings,
    aiExplanation,
    uncertainItems,
    ocrPages,

    requiresDoctorReview: true,
    safetyDisclaimer: 'Raw document text and educational explanations preserved. No medical diagnosis generated.',
  }
}

export interface DiagnosticErrorInfo {
  name: string
  message: string
  code?: string
  details?: string
  hint?: string
  status?: number
  operation: string
}

export function extractDiagnosticError(
  err: unknown,
  operation: string
): DiagnosticErrorInfo {
  if (err && typeof err === 'object') {
    const e = err as {
      name?: string
      message?: string
      code?: string
      details?: string
      hint?: string
      status?: number
    }
    return {
      name: e.name || (err instanceof Error ? err.name : 'PostgrestError'),
      message: e.message || (err instanceof Error ? err.message : 'Unknown database error'),
      code: e.code,
      details: e.details,
      hint: e.hint,
      status: e.status,
      operation,
    }
  }
  if (err instanceof Error) {
    return {
      name: err.name,
      message: err.message,
      operation,
    }
  }
  return {
    name: 'UnknownError',
    message: String(err),
    operation,
  }
}

export function logDiagnosticError(diag: DiagnosticErrorInfo): void {
  const parts: string[] = [`[${diag.operation}] ${diag.message}`]
  if (diag.code) parts.push(`Code: ${diag.code}`)
  if (diag.status) parts.push(`Status: ${diag.status}`)
  if (diag.details) parts.push(`Details: ${diag.details}`)
  if (diag.hint) parts.push(`Hint: ${diag.hint}`)

  console.error(parts.join(' | '), {
    operation: diag.operation,
    code: diag.code,
    message: diag.message,
    details: diag.details,
    hint: diag.hint,
    status: diag.status,
  })
}

/**
 * Fetch health reports for all family members owned by authenticated user,
 * or filtered by a specific memberId.
 * Accepts optional preloadedMembers to prevent redundant N+1 queries.
 */
export async function fetchHealthReports(
  memberId?: string,
  preloadedMembers?: { id: string; name: string }[]
): Promise<MedicalReport[]> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
      const { INITIAL_REPORTS } = await import('@/lib/mock-data')
      return INITIAL_REPORTS
    }
    const diag = extractDiagnosticError(authError, 'authentication')
    logDiagnosticError(diag)
    throw new Error('User not authenticated', { cause: authError })
  }

  const memberMap = new Map<string, string>()
  const userMemberIds: string[] = []

  // 1. Reuse preloaded members if available to avoid redundant round-trips
  if (preloadedMembers && Array.isArray(preloadedMembers)) {
    for (const m of preloadedMembers) {
      if (m?.id) {
        memberMap.set(m.id, m.name || 'Family Member')
        userMemberIds.push(m.id)
      }
    }
  } else {
    // 2. Otherwise query family_members for this user
    const { data: members, error: mError } = await supabase
      .from('family_members')
      .select('id, name')
      .eq('user_id', user.id)

    if (mError) {
      const diag = extractDiagnosticError(mError, 'family-member-query')
      logDiagnosticError(diag)
      throw new Error(
        `Failed to fetch family members for reports: ${mError.message || 'Database error'}`,
        { cause: mError }
      )
    }

    for (const m of members || []) {
      if (m?.id) {
        memberMap.set(m.id, m.name || 'Family Member')
        userMemberIds.push(m.id)
      }
    }
  }

  // 3. Handle zero family members as a legitimate empty state
  if (userMemberIds.length === 0) {
    return []
  }

  let query = supabase.from('health_reports').select('*')

  if (memberId) {
    if (!userMemberIds.includes(memberId)) {
      throw new Error('Family member not found or access denied')
    }
    query = query.eq('member_id', memberId)
  } else {
    query = query.in('member_id', userMemberIds)
  }

  const { data: reportsData, error: rError } = await query.order('created_at', { ascending: false })

  if (rError) {
    const diag = extractDiagnosticError(rError, 'reports-query')
    logDiagnosticError(diag)
    throw new Error(
      `Failed to fetch health reports: ${rError.message || 'Database error'}`,
      { cause: rError }
    )
  }

  return (reportsData as DbHealthReport[]).map((dbReport) => {
    const name = memberMap.get(dbReport.member_id) || 'Family Member'
    return mapDbReportToUi(dbReport, name)
  })
}

/**
 * Fetch a single health report by ID with ownership check.
 */
export async function fetchHealthReportById(
  reportId: string
): Promise<{ dbReport: DbHealthReport; memberName: string } | null> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  const { data: report, error: rError } = await supabase
    .from('health_reports')
    .select('*')
    .eq('id', reportId)
    .maybeSingle()

  if (rError || !report) {
    return null
  }

  // Verify ownership of the member associated with this report
  const { data: member, error: mError } = await supabase
    .from('family_members')
    .select('id, name')
    .eq('id', report.member_id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (mError || !member) {
    throw new Error('Access denied: report does not belong to an authorized family member')
  }

  return {
    dbReport: report as DbHealthReport,
    memberName: member.name,
  }
}

/**
 * Upload a real medical report file to Supabase Storage bucket 'family-health-files'
 * and create the corresponding record in 'public.health_reports'.
 */
export async function uploadHealthReport(params: {
  file: File
  memberId: string
  reportTitle: string
  category?: string
  rawText?: string
  aiSummary?: Record<string, unknown>
}): Promise<MedicalReport> {
  const { file, memberId, reportTitle, category, rawText, aiSummary } = params

  if (!file) {
    throw new Error('No file selected')
  }

  if (file.size === 0) {
    throw new Error('Selected file is empty')
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File size exceeds maximum allowed limit of 10MB')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || ''
  if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new Error('Unsupported file format. Only PDF, JPG, JPEG, and PNG files are supported.')
  }

  // Authenticate user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  // Verify family member ownership
  const { data: member, error: mError } = await supabase
    .from('family_members')
    .select('id, name')
    .eq('id', memberId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (mError || !member) {
    throw new Error('Family member not found or access denied')
  }

  // Generate user-scoped storage key: reports/{user_id}/{member_id}/{timestamp}_{uuid_short}.{ext}
  const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14)
  const randomHex = Math.random().toString(36).substring(2, 10)
  const storageKey = `reports/${user.id}/${memberId}/${timestamp}_${randomHex}.${ext || 'pdf'}`

  let uploadedKey = storageKey

  // Attempt upload via backend endpoint first (uses service role key to bypass client storage RLS restrictions securely after verifying member ownership)
  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('member_id', memberId)

    const backendUrl = process.env.NEXT_PUBLIC_FASTAPI_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
    const response = await fetch(`${backendUrl}/api/reports/upload`, {
      method: 'POST',
      body: formData,
    })

    if (response.ok) {
      const result = await response.json()
      if (result.file_url) {
        uploadedKey = result.file_url
      }
    } else {
      // Fallback: try direct Supabase storage upload
      const { error: storageError } = await supabase.storage
        .from('family-health-files')
        .upload(storageKey, file, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        })

      if (storageError) {
        throw new Error(`File storage upload failed: ${storageError.message}`)
      }
    }
  } catch (err: unknown) {
    // If backend upload fetch failed, fallback to direct Supabase storage upload
    const { error: storageError } = await supabase.storage
      .from('family-health-files')
      .upload(storageKey, file, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      })

    if (storageError) {
      const msg = err instanceof Error ? err.message : storageError.message
      throw new Error(`File storage upload failed: ${msg}`)
    }
  }

  // Create health_reports record in database
  const insertPayload: Record<string, unknown> = {
    member_id: memberId,
    file_url: uploadedKey,
    file_name: reportTitle.trim() || file.name,
    report_type: category || 'Medical Document',
    report_date: null,
    hospital_name: null,
    doctor_name: null,
    raw_text: rawText || null,
    ai_summary: aiSummary ? JSON.stringify(aiSummary) : null,
    processing_status: aiSummary ? 'completed' : 'uploaded',
  }

  let insertedData: DbHealthReport | null = null
  let { data, error: dbError } = await supabase
    .from('health_reports')
    .insert([insertPayload])
    .select()
    .single()

  if (dbError && dbError.message.includes('processing_status')) {
    delete insertPayload.processing_status
    const retryRes = await supabase
      .from('health_reports')
      .insert([insertPayload])
      .select()
      .single()
    data = retryRes.data
    dbError = retryRes.error
  }

  if (dbError || !data) {
    console.error('Error inserting health_reports record:', dbError)
    // Attempt clean up of stored file
    await supabase.storage.from('family-health-files').remove([uploadedKey])
    throw new Error(`Database report creation failed: ${dbError?.message || 'Unknown database error'}`)
  }

  insertedData = data as DbHealthReport

  // Trigger real automatic medical document pipeline in backend
  try {
    const backendUrl = process.env.NEXT_PUBLIC_FASTAPI_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
    const { data: { session } } = await supabase.auth.getSession()
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`
    }
    fetch(`${backendUrl}/api/reports/${insertedData.id}/process-pipeline`, {
      method: 'POST',
      headers,
    }).catch(err => console.warn('Pipeline background trigger notice:', err))
  } catch (pipeErr) {
    console.warn('Failed to trigger automatic document pipeline:', pipeErr)
  }

  return mapDbReportToUi(insertedData, member.name)
}

/**
 * Generate a secure signed URL for accessing a private document from 'family-health-files'.
 */
export async function getSignedReportUrl(filePath: string): Promise<string | null> {
  if (!filePath) return null

  if (filePath.startsWith('http://') || filePath.startsWith('https://') || filePath.startsWith('blob:')) {
    return filePath
  }

  let cleanKey = filePath.trim()
  if (cleanKey.startsWith('family-health-files/')) {
    cleanKey = cleanKey.replace('family-health-files/', '')
  }

  try {
    const { data, error } = await supabase.storage
      .from('family-health-files')
      .createSignedUrl(cleanKey, 3600)

    if (error || !data?.signedUrl) {
      console.warn('Notice: Could not generate signed URL for storage key:', cleanKey, error?.message)
      return null
    }

    return data.signedUrl
  } catch (err) {
    console.warn('Notice: Exception generating signed URL for storage key:', cleanKey, err)
    return null
  }
}

/**
 * Safely deletes a medical report record and its associated storage file from 'family-health-files'.
 * Enforces ownership check against authenticated user.
 */
export async function deleteHealthReport(reportId: string): Promise<void> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  // 1. Fetch report details to identify member_id and file_url
  const { data: report, error: fetchError } = await supabase
    .from('health_reports')
    .select('id, member_id, file_url')
    .eq('id', reportId)
    .maybeSingle()

  if (fetchError || !report) {
    throw new Error('Medical document not found')
  }

  // 2. Verify member belongs to this authenticated user
  const { data: member, error: memberError } = await supabase
    .from('family_members')
    .select('id')
    .eq('id', report.member_id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (memberError || !member) {
    throw new Error('Access denied: you do not have permission to delete this document')
  }

  // 3. Remove from private Supabase Storage if file_url is a storage key
  if (report.file_url && !report.file_url.startsWith('http://') && !report.file_url.startsWith('https://')) {
    let storageKey = report.file_url.trim()
    if (storageKey.startsWith('family-health-files/')) {
      storageKey = storageKey.replace('family-health-files/', '')
    }
    const { error: storageError } = await supabase.storage
      .from('family-health-files')
      .remove([storageKey])

    if (storageError) {
      console.warn('[Storage Notice] Could not delete file from storage bucket:', storageError.message)
    }
  }

  // 4. Delete database record
  const { error: deleteError } = await supabase
    .from('health_reports')
    .delete()
    .eq('id', reportId)

  if (deleteError) {
    throw new Error(`Failed to delete medical document record: ${deleteError.message}`)
  }
}
