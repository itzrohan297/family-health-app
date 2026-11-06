// frontend/src/lib/services/whatsapp.ts
import { supabase } from '@/lib/supabase'

export interface WhatsAppPreferences {
  medication_reminders_enabled: boolean
  emergency_alerts_enabled: boolean
  checkup_reminders_enabled?: boolean
  phone_number?: string | null
  is_verified?: boolean
}

export interface WhatsAppMessageLog {
  id: string
  recipient_phone: string
  message_type: 'test' | 'medication_reminder' | 'emergency_alert' | 'verification' | 'general'
  template_name?: string | null
  body_preview?: string | null
  meta_message_id?: string | null
  status: 'queued' | 'dispatched' | 'sent' | 'delivered' | 'read' | 'failed'
  error_details?: Record<string, unknown> | null
  dispatched_at?: string | null
  delivered_at?: string | null
  read_at?: string | null
  created_at: string
}

export interface WhatsAppMetaStatus {
  configured: boolean
  connected: boolean
  user_linked: boolean
  user_phone: string | null
  user_id?: string | null
  meta_phone_number_id: string | null
  meta_display_phone_number?: string | null
  verified_name?: string | null
  quality_rating?: string
  api_version?: string
  status: string
  message?: string
  error?: string
  missing_env_vars?: string[]
  preferences?: WhatsAppPreferences
}

export interface WhatsAppStatus {
  connected: boolean
  status: string
  phone_number: string | null
  selected_member_id: string | null
  language?: string
  last_seen_at?: string | null
  configured?: boolean
}

export interface LinkCodeResponse {
  user_id?: string
  link_code?: string
  expires_at?: string
  instructions?: string
  message?: string
  configured?: boolean
}

async function getAuthHeader(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session) {
    throw new Error('User not authenticated')
  }
  return {
    Authorization: `Bearer ${session.access_token}`,
    'Content-Type': 'application/json',
  }
}

/**
 * Fetch real connection & health status from server Meta WhatsApp endpoint
 */
export async function fetchWhatsAppMetaStatus(): Promise<WhatsAppMetaStatus> {
  try {
    const headers = await getAuthHeader().catch(() => ({ 'Content-Type': 'application/json' }))
    const res = await fetch('/api/whatsapp/status', { headers })
    if (!res.ok) {
      return {
        configured: false,
        connected: false,
        user_linked: false,
        user_phone: null,
        meta_phone_number_id: null,
        status: 'Unreachable',
        error: `HTTP ${res.status}`,
      }
    }
    return await res.json()
  } catch (err: unknown) {
    return {
      configured: false,
      connected: false,
      user_linked: false,
      user_phone: null,
      meta_phone_number_id: null,
      status: 'Error',
      error: err instanceof Error ? err.message : 'Network failure',
    }
  }
}

/**
 * Backwards compatible fetchWhatsAppStatus wrapper
 */
export async function fetchWhatsAppStatus(): Promise<WhatsAppStatus> {
  const meta = await fetchWhatsAppMetaStatus()
  return {
    connected: meta.connected && meta.user_linked,
    status: meta.status,
    phone_number: meta.user_phone,
    selected_member_id: null,
    configured: meta.configured,
  }
}

/**
 * Request real 6-digit WhatsApp verification code sent to phone number via Meta Graph API
 */
export async function requestWhatsAppLink(
  phoneNumber: string
): Promise<{ success: boolean; message?: string; expires_at: string; instructions?: string }> {
  const headers = await getAuthHeader()
  const res = await fetch('/api/whatsapp/link', {
    method: 'POST',
    headers,
    body: JSON.stringify({ phone_number: phoneNumber }),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || data.message || 'Failed to dispatch WhatsApp verification code')
  }
  return data
}

/**
 * Verify 6-digit code received via WhatsApp
 */
export async function verifyWhatsAppCode(
  code: string
): Promise<{ success: boolean; phone_number: string; message: string }> {
  const headers = await getAuthHeader()
  const res = await fetch('/api/whatsapp/verify', {
    method: 'POST',
    headers,
    body: JSON.stringify({ code }),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || data.message || 'Invalid or expired verification code')
  }
  return data
}

/**
 * Send real WhatsApp test alert via Meta Graph API
 */
export async function sendTestWhatsAppAlert(
  customMessage?: string
): Promise<{ success: boolean; message_id: string; note: string; recipient: string }> {
  const headers = await getAuthHeader()
  const res = await fetch('/api/whatsapp/send-test', {
    method: 'POST',
    headers,
    body: JSON.stringify({ message: customMessage }),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || data.message || 'Failed to send WhatsApp test alert')
  }
  return data
}

/**
 * Fetch recent WhatsApp messages and delivery statuses for current user
 */
export async function fetchWhatsAppLogs(): Promise<WhatsAppMessageLog[]> {
  try {
    const headers = await getAuthHeader()
    const res = await fetch('/api/whatsapp/logs', { headers })
    if (!res.ok) return []
    const data = await res.json()
    return data.messages || []
  } catch {
    return []
  }
}

/**
 * Fetch WhatsApp notification preferences
 */
export async function fetchWhatsAppPreferences(): Promise<WhatsAppPreferences> {
  const headers = await getAuthHeader()
  const res = await fetch('/api/whatsapp/preferences', { headers })
  if (!res.ok) {
    throw new Error('Failed to fetch preferences')
  }
  return await res.json()
}

/**
 * Update WhatsApp notification preferences
 */
export async function updateWhatsAppPreferences(
  prefs: Partial<WhatsAppPreferences>
): Promise<{ success: boolean; preferences: WhatsAppPreferences }> {
  const headers = await getAuthHeader()
  const res = await fetch('/api/whatsapp/preferences', {
    method: 'POST',
    headers,
    body: JSON.stringify(prefs),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to update preferences')
  }
  return data
}

/**
 * Trigger medication reminder via WhatsApp
 */
export async function triggerWhatsAppReminder(payload: {
  medicine_name: string
  dosage?: string
  instructions?: string
  scheduled_time?: string
  member_name?: string
  medicine_id?: string
}): Promise<{ success: boolean; message_id: string; status: string }> {
  const headers = await getAuthHeader()
  const res = await fetch('/api/whatsapp/reminders/send', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to dispatch reminder via WhatsApp')
  }
  return data
}

/**
 * Trigger emergency alert broadcast via WhatsApp
 */
export async function triggerWhatsAppEmergencyAlert(payload: {
  member_name: string
  blood_group?: string
  allergies?: string
  emergency_contact?: string
  current_location_note?: string
}): Promise<{ success: boolean; message_id: string; status: string }> {
  const headers = await getAuthHeader()
  const res = await fetch('/api/whatsapp/emergency', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to dispatch emergency alert via WhatsApp')
  }
  return data
}

/**
 * Disconnect WhatsApp linking for this account
 */
export async function disconnectWhatsApp(): Promise<void> {
  const headers = await getAuthHeader()
  const res = await fetch('/api/whatsapp/disconnect', {
    method: 'POST',
    headers,
  })

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error(errBody.detail || 'Failed to disconnect WhatsApp')
  }
}

/**
 * Legacy link code request for backwards compatibility
 */
export async function requestWhatsAppLinkCode(phoneNumber?: string): Promise<LinkCodeResponse> {
  if (phoneNumber) {
    const res = await requestWhatsAppLink(phoneNumber)
    return {
      instructions: res.message || res.instructions,
      expires_at: res.expires_at,
    }
  }
  return {
    instructions: 'Please provide a valid E.164 phone number.',
  }
}

/**
 * Legacy verify link for backwards compatibility
 */
export async function verifyWhatsAppLink(_phoneNumber: string, linkCode: string): Promise<void> {
  await verifyWhatsAppCode(linkCode)
}
