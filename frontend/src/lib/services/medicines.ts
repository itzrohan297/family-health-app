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
    if (!res.ok) {
      console.warn('Failed to fetch medicines from backend API, fallback to empty array')
      return []
    }
    const data = await res.json()
    return data.data || []
  } catch (err) {
    console.error('Error fetching medicines:', err)
    return []
  }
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
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/medicines/manual`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    throw new Error('Failed to create manual medicine')
  }

  const data = await res.json()
  return data.data || null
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

export interface MedicineScanCandidate {
  medicine_name?: string | null
  brand_name?: string | null
  generic_name?: string | null
  strength?: string | null
  dosage_form?: string | null
  manufacturer?: string | null
  pack_size?: string | null
  visible_instructions?: string | null
  confidence?: number
}

export interface MedicineScanResponse {
  success: boolean
  provider_used: string
  is_fallback: boolean
  candidate: MedicineScanCandidate
  uncertain_fields: string[]
  source_text: string
  disclaimer: string
}

export async function scanMedicinePhoto(file: File, memberId?: string): Promise<MedicineScanResponse> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    throw new Error('User not authenticated')
  }

  const formData = new FormData()
  formData.append('file', file)
  if (memberId) {
    formData.append('member_id', memberId)
  }

  const res = await fetch(`${API_BASE_URL}/api/medicines/scan`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session.access_token}`
    },
    body: formData
  })

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}))
    throw new Error(errData.detail || 'Failed to scan medicine photo')
  }

  return await res.json()
}

