import { supabase } from '@/lib/supabase'

export interface WhatsAppMetaStatus {
  configured: boolean
  connected: boolean
  user_linked: boolean
  user_phone: string | null
  meta_phone_number_id: string | null
  meta_display_phone_number?: string | null
  verified_name?: string | null
  quality_rating?: string
  status: string
  message?: string
  error?: string
  webhook_verify_token_configured?: boolean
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
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    throw new Error('User not authenticated')
  }
  return {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json',
  }
}

/**
 * Fetch real status from Meta WhatsApp Cloud API server endpoint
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
export async function requestWhatsAppLink(phoneNumber: string): Promise<{ success: boolean; message: string; expires_at: string }> {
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
export async function verifyWhatsAppCode(code: string): Promise<{ success: boolean; phone_number: string; message: string }> {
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
export async function sendTestWhatsAppAlert(customMessage?: string): Promise<{ success: boolean; meta_message_id: string; message: string }> {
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
      instructions: res.message,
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
