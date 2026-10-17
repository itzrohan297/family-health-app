import { supabase } from '@/lib/supabase'

export interface WhatsAppStatus {
  connected: boolean
  status: string
  phone_number: string | null
  selected_member_id: string | null
  language?: string
  last_seen_at?: string | null
}

export interface LinkCodeResponse {
  user_id: string
  link_code: string
  expires_at: string
  instructions: string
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

export async function fetchWhatsAppStatus(): Promise<WhatsAppStatus> {
  try {
    const headers = await getAuthHeader()
    const res = await fetch(`${API_BASE_URL}/api/whatsapp/status`, { headers })
    if (!res.ok) {
      return {
        connected: false,
        status: 'Not Connected',
        phone_number: null,
        selected_member_id: null,
      }
    }
    return await res.json()
  } catch (err) {
    console.error('Error fetching WhatsApp status:', err)
    return {
      connected: false,
      status: 'Not Connected',
      phone_number: null,
      selected_member_id: null,
    }
  }
}

export async function requestWhatsAppLinkCode(phoneNumber?: string): Promise<LinkCodeResponse> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/whatsapp/link-code`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ phone_number: phoneNumber }),
  })

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error(errBody.detail || 'Failed to request link code')
  }

  return await res.json()
}

export async function verifyWhatsAppLink(phoneNumber: string, linkCode: string): Promise<void> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/whatsapp/verify-link`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      phone_number: phoneNumber,
      link_code: linkCode,
    }),
  })

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error(errBody.detail || 'Failed to verify WhatsApp link')
  }
}

export async function disconnectWhatsApp(): Promise<void> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/whatsapp/disconnect`, {
    method: 'DELETE',
    headers,
  })

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error(errBody.detail || 'Failed to disconnect WhatsApp')
  }
}
