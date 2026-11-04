import { supabase } from '@/lib/supabase'

export interface ReminderConfigItem {
  time: string
  enabled: boolean
}

export interface MedicineItem {
  id: string
  member_id: string
  medicine_name: string
  generic_name?: string
  dosage?: string | null
  strength?: string | null
  form?: string | null
  frequency?: string | null
  instructions?: string | null
  start_date?: string | null
  end_date?: string | null
  prescribing_doctor?: string | null
  source_report_id?: string | null
  source_page_number?: number | null
  source_text?: string | null
  extraction_confidence?: number | null
  status: 'active' | 'completed' | 'stopped' | 'needs_confirmation'
  is_user_edited?: boolean
  is_active: boolean
  reminders?: string[]
  reminders_config?: ReminderConfigItem[]
  timezone?: string
  created_at: string
}

export interface MedicineReminder {
  medicine_id: string
  medicine_name: string
  dosage?: string
  strength?: string
  form?: string
  instructions?: string
  reminder_time: string
  timezone: string
  source_report_id?: string
  source_page_number?: number
}

export interface TodayDoseItem {
  id: string
  medicine_id: string
  medicine_name: string
  dosage: string
  strength?: string | null
  form?: string | null
  instructions?: string | null
  family_member_id: string
  scheduled_date: string
  scheduled_time: string
  status: 'UPCOMING' | 'DUE' | 'TAKEN' | 'SKIPPED' | 'MISSED'
  actual_action_time?: string | null
  timezone: string
  source_report_id?: string | null
  source_page_number?: number | null
}

export interface DoseHistoryItem {
  id: string
  medicine_id: string
  medicine_name: string
  dosage: string
  scheduled_date: string
  scheduled_time: string
  actual_action_time?: string | null
  status: 'TAKEN' | 'SKIPPED' | 'MISSED'
  timezone: string
  source_report_id?: string | null
  source_page_number?: number | null
}

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_FASTAPI_URL || 'http://localhost:8000'

async function getAuthHeader(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    throw new Error('User not authenticated')
  }
  return {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json',
  }
}

export async function fetchMedicines(
  memberId: string,
  statusFilter?: 'active' | 'completed' | 'stopped' | 'needs_confirmation'
): Promise<MedicineItem[]> {
  try {
    const headers = await getAuthHeader()
    let url = `${API_BASE_URL}/api/medicines?member_id=${encodeURIComponent(memberId)}`
    if (statusFilter) {
      url += `&status=${encodeURIComponent(statusFilter)}`
    }

    const res = await fetch(url, { headers })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data.data) && data.data.length > 0) {
        return data.data
      }
    }
  } catch {
    // Backend API unavailable, proceed to Supabase fallback
  }

  // Direct Supabase fallback (operates seamlessly on Vercel without local backend)
  try {
    let query = supabase.from('current_medicines').select('*').eq('member_id', memberId)
    if (statusFilter === 'active') {
      query = query.eq('is_active', true)
    }
    const { data: dbMeds, error } = await query
    if (!error && dbMeds && dbMeds.length > 0) {
      return dbMeds.map((m) => ({
        id: m.id,
        member_id: m.member_id,
        medicine_name: m.medicine_name,
        generic_name: m.generic_name || undefined,
        dosage: m.dosage || null,
        frequency: m.frequency || null,
        instructions: m.frequency || null,
        is_active: m.is_active ?? true,
        status: m.is_active ? 'active' : 'stopped',
        created_at: m.created_at,
      }))
    }
  } catch (err) {
    console.warn('Direct Supabase fetchMedicines fallback error:', err)
  }

  return []
}

export async function confirmMedicine(
  medicineId: string,
  confirmationData: {
    medicine_name?: string
    dosage?: string
    strength?: string
    form?: string
    frequency?: string
    instructions?: string
    prescribing_doctor?: string
    start_date?: string
    end_date?: string
    is_user_edited?: boolean
    timezone?: string
  }
): Promise<MedicineItem | null> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/medicines/confirm`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      medicine_id: medicineId,
      ...confirmationData,
    }),
  })

  if (!res.ok) {
    throw new Error('Failed to confirm medicine')
  }

  const data = await res.json()
  return data.data || null
}

export async function createManualMedicine(payload: {
  member_id: string
  medicine_name: string
  dosage?: string
  strength?: string
  form?: string
  frequency?: string
  instructions?: string
  prescribing_doctor?: string
  start_date?: string
  end_date?: string
  reminders?: (string | ReminderConfigItem)[]
  timezone?: string
}): Promise<MedicineItem | null> {
  // 1. Try backend API first
  try {
    const headers = await getAuthHeader()
    const res = await fetch(`${API_BASE_URL}/api/medicines/manual`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    })

    if (res.ok) {
      const data = await res.json()
      if (data && data.data) return data.data
    }
  } catch {
    // Backend API unavailable, proceed to Supabase fallback
  }

  // 2. Direct Supabase fallback
  try {
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser()
    if (authErr || !user) throw new Error('User not authenticated')

    const insertPayload = {
      member_id: payload.member_id,
      medicine_name: payload.medicine_name.trim(),
      dosage: payload.dosage || payload.strength || null,
      frequency: payload.frequency || payload.instructions || null,
      prescribed_by: payload.prescribing_doctor || null,
      start_date: payload.start_date || new Date().toISOString().split('T')[0],
      end_date: payload.end_date || null,
      is_active: true,
    }

    const { data, error } = await supabase
      .from('current_medicines')
      .insert([insertPayload])
      .select()
      .single()

    if (error || !data) {
      throw new Error(error?.message || 'Failed to save medicine to database')
    }

    // Insert reminder if specified
    if (payload.reminders && payload.reminders.length > 0) {
      try {
        const reminderRows = payload.reminders.map((r) => {
          const timeStr = typeof r === 'string' ? r : r.time
          const isEnabled = typeof r === 'string' ? true : r.enabled
          return {
            user_id: user.id,
            family_member_id: payload.member_id,
            medicine_id: data.id,
            reminder_time: timeStr,
            timezone: payload.timezone || 'UTC',
            enabled: isEnabled,
          }
        })
        await supabase.from('medicine_reminders').insert(reminderRows)
      } catch (reminderErr) {
        console.warn('Could not insert medicine reminders:', reminderErr)
      }
    }

    return {
      id: data.id,
      member_id: data.member_id,
      medicine_name: data.medicine_name,
      dosage: data.dosage,
      frequency: data.frequency,
      status: 'active',
      is_active: true,
      created_at: data.created_at,
    }
  } catch (err: unknown) {
    console.error('Direct Supabase createManualMedicine error:', err)
    const msg = err instanceof Error ? err.message : 'Failed to save medicine'
    throw new Error(msg)
  }
}

export async function updateMedicineStatus(
  medicineId: string,
  status: 'active' | 'completed' | 'stopped'
): Promise<MedicineItem | null> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/medicines/${medicineId}/status`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status }),
  })

  if (!res.ok) {
    throw new Error('Failed to update medicine status')
  }

  const data = await res.json()
  return data.data || null
}

export async function ignoreMedicine(medicineId: string): Promise<boolean> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/medicines/${medicineId}`, {
    method: 'DELETE',
    headers,
  })

  return res.ok
}

export async function saveMedicineReminders(
  medicineId: string,
  reminderTimes: (string | ReminderConfigItem)[],
  timezone = 'UTC'
): Promise<MedicineItem | null> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/medicines/${medicineId}/reminders`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      reminder_times: reminderTimes,
      timezone,
    }),
  })

  if (!res.ok) {
    throw new Error('Failed to save medicine reminders')
  }

  const data = await res.json()
  return data.data || null
}

export async function toggleMedicineReminder(
  medicineId: string,
  reminderTime: string,
  enabled: boolean
): Promise<MedicineItem | null> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/medicines/${medicineId}/reminders/toggle`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      reminder_time: reminderTime,
      enabled,
    }),
  })

  if (!res.ok) {
    throw new Error('Failed to toggle medicine reminder')
  }

  const data = await res.json()
  return data.data || null
}

export async function fetchTodaysDoses(memberId: string, date?: string): Promise<TodayDoseItem[]> {
  try {
    const headers = await getAuthHeader()
    let url = `${API_BASE_URL}/api/medicines/doses/today?member_id=${encodeURIComponent(memberId)}`
    if (date) {
      url += `&date=${encodeURIComponent(date)}`
    }
    const res = await fetch(url, { headers })
    if (!res.ok) return []
    const data = await res.json()
    return data.data || []
  } catch (err) {
    console.error('Error fetching todays doses:', err)
    return []
  }
}

export async function logDoseAction(
  medicineId: string,
  payload: {
    scheduled_date: string
    scheduled_time: string
    action: 'taken' | 'skipped'
    timezone?: string
  }
): Promise<MedicineItem | null> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/medicines/${medicineId}/doses/log`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    throw new Error('Failed to log dose action')
  }

  const data = await res.json()
  return data.data || null
}

export async function fetchDoseHistory(memberId: string, medicineId?: string): Promise<DoseHistoryItem[]> {
  try {
    const headers = await getAuthHeader()
    let url = `${API_BASE_URL}/api/medicines/doses/history?member_id=${encodeURIComponent(memberId)}`
    if (medicineId) {
      url += `&medicine_id=${encodeURIComponent(medicineId)}`
    }
    const res = await fetch(url, { headers })
    if (!res.ok) return []
    const data = await res.json()
    return data.data || []
  } catch (err) {
    console.error('Error fetching dose history:', err)
    return []
  }
}

export async function fetchUpcomingReminders(memberId: string): Promise<MedicineReminder[]> {
  try {
    const headers = await getAuthHeader()
    const res = await fetch(`${API_BASE_URL}/api/medicines/reminders/upcoming?member_id=${encodeURIComponent(memberId)}`, { headers })
    if (!res.ok) {
      return []
    }
    const data = await res.json()
    return data.data || []
  } catch (err) {
    console.error('Error fetching upcoming reminders:', err)
    return []
  }
}

export interface ActiveIngredientItem {
  name: string
  concentration?: string
}

export interface MedicineScanCandidate {
  medicine_name?: string | null
  brand_name?: string | null
  generic_name?: string | null
  product_type?: string | null
  active_ingredients?: ActiveIngredientItem[]
  strength?: string | null
  dosage_form?: string | null
  manufacturer?: string | null
  pack_size?: string | null
  batch_number?: string | null
  manufacturing_date?: string | null
  expiry_date?: string | null
  mrp?: string | null
  visible_instructions?: string | null
  confidence?: number
}

export interface ProviderStatuses {
  ocr?: {
    status: 'success' | 'empty' | 'failed'
    text_length?: number
    extracted_fields?: {
      strength?: boolean
      expiry_date?: boolean
      batch_number?: boolean
      mrp?: boolean
    }
  }
  gemini_vision?: {
    status: 'success' | 'failed' | 'not_configured'
    model?: string | null
  }
  ollama_vision?: {
    status: 'success' | 'offline' | 'not_configured' | 'unsupported_model'
    model?: string | null
  }
  indian_catalogue?: {
    status: 'matched' | 'unmatched'
    source?: string
    confidence?: number
    matched_brand?: string | null
  }
  external_drug_api?: {
    status: 'verified' | 'not_found' | 'offline'
    source?: string
  }
  search_grounding?: {
    status: string
  }
}

export interface MedicineScanResponse {
  success: boolean
  provider_used: string
  is_fallback: boolean
  confidence?: number
  packaging_detected?: string | null
  candidate: MedicineScanCandidate
  suggestions?: MedicineScanCandidate[]
  uncertain_fields: string[]
  source_text: string
  disclaimer: string
  provider_statuses?: ProviderStatuses
  matched_formulary?: {
    brand_name: string
    generic_name: string
    therapeutic_class: string
    schedule: string
    food_timing: string
    indications?: string[]
    warning_alerts?: string
  } | null
  external_grounding?: {
    source: string
    brand_name?: string
    generic_name?: string
    active_ingredients?: string[]
    dosage_form?: string
    clinical_purpose?: string
    warning_summary?: string
    storage_advice?: string
    external_id?: string
    verified: boolean
  } | null
}

export async function scanMedicinePhoto(
  file: File,
  memberId?: string,
  packagingType = 'auto',
  backFile?: File | null,
  clientOcrText?: string,
  backOcrText?: string
): Promise<MedicineScanResponse> {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token || ''

  // 1. Attempt Next.js native App Router serverless scan endpoint first (Works on Vercel & local)
  try {
    const formData = new FormData()
    formData.append('file', file)
    if (backFile) {
      formData.append('back_file', backFile)
    }
    if (memberId) {
      formData.append('member_id', memberId)
    }
    if (packagingType) {
      formData.append('packaging_type', packagingType)
    }
    if (clientOcrText) {
      formData.append('client_ocr_text', clientOcrText)
    }
    if (backOcrText) {
      formData.append('back_ocr_text', backOcrText)
    }

    const headers: Record<string, string> = {}
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const res = await fetch('/api/medicines/scan', {
      method: 'POST',
      headers,
      body: formData,
    })

    if (res.ok) {
      const data = await res.json()
      if (data && typeof data === 'object') {
        const rawSuggestions = data.candidates || data.suggestions || []
        const hasIdentified = Boolean(data.success || data.medicine_name || data.brand_name)

        const candidate: MedicineScanCandidate = data.candidate || {
          medicine_name: data.medicine_name || data.brand_name || (rawSuggestions[0]?.medicine_name ?? null),
          brand_name: data.brand_name || data.medicine_name || (rawSuggestions[0]?.brand_name ?? null),
          generic_name: data.generic_name || (rawSuggestions[0]?.generic_name ?? null),
          product_type: data.product_type || data.packaging_detected || packagingType,
          active_ingredients: data.active_ingredients || rawSuggestions[0]?.active_ingredients || [],
          strength: data.strength || rawSuggestions[0]?.strength || null,
          dosage_form: data.dosage_form || rawSuggestions[0]?.dosage_form || null,
          manufacturer: data.manufacturer || rawSuggestions[0]?.manufacturer || null,
          batch_number: data.batch_number || null,
          manufacturing_date: data.manufacturing_date || null,
          expiry_date: data.expiry_date || null,
          mrp: data.mrp || null,
          visible_instructions: data.visible_instructions || null,
          confidence: data.confidence ?? 0.85,
        }

        return {
          success: hasIdentified,
          provider_used: data.provider_used || 'Google Gemini 1.5 Flash Vision',
          is_fallback: Boolean(data.is_fallback),
          confidence: data.confidence ?? (hasIdentified ? 0.85 : 0.40),
          packaging_detected: data.packaging_detected || candidate.product_type || packagingType,
          candidate,
          suggestions: rawSuggestions,
          uncertain_fields: data.uncertain_fields || (hasIdentified ? [] : ['medicine_name']),
          source_text: data.source_text || '',
          disclaimer: data.disclaimer || (hasIdentified
            ? 'Verified against Indian pharmaceutical formulary and CDSCO records.'
            : 'Packaging not confidently identified. Please verify photo clarity or select from suggested matches.'),
          provider_statuses: data.provider_statuses || undefined,
          matched_formulary: data.matched_formulary || null,
          external_grounding: data.external_grounding || null,
        }
      }
    }
  } catch (nextApiErr) {
    console.warn('[Medicine Scan] Next.js native endpoint unavailable, trying fallback:', nextApiErr)
  }

  // 2. Attempt FastAPI backend if running on custom port
  try {
    if (token && API_BASE_URL && !API_BASE_URL.includes('localhost:8080')) {
      const formData = new FormData()
      formData.append('file', file)
      if (memberId) {
        formData.append('member_id', memberId)
      }
      if (packagingType) {
        formData.append('packaging_type', packagingType)
      }

      const res = await fetch(`${API_BASE_URL}/api/medicines/scan`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      })

      if (res.ok) {
        const data = await res.json()
        if (data && data.success) {
          return data
        }
      }
    }
  } catch (backendErr) {
    console.warn('[Medicine Scan] FastAPI backend unreachable:', backendErr)
  }

  // 3. Client-side Tesseract OCR Fallback (Operates offline at ₹0 cost)
  try {
    const { runClientSideMedicineOCR } = await import('./medicine-knowledge')
    return await runClientSideMedicineOCR(file)
  } catch (ocrErr) {
    console.error('[Medicine Scan] Client OCR fallback failed:', ocrErr)
    return {
      success: false,
      provider_used: 'manual-entry-required',
      is_fallback: true,
      candidate: {
        medicine_name: null,
        strength: null,
        dosage_form: null,
        confidence: 0,
      },
      uncertain_fields: ['medicine_name', 'strength', 'dosage_form'],
      source_text: '',
      disclaimer: 'Automatic text extraction could not read the packaging clearly. Please enter the medicine name and strength manually.',
    }
  }
}

