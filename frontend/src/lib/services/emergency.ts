import { supabase } from '@/lib/supabase'

export interface DbEmergencyCard {
  id: string
  user_id: string
  family_member_id: string
  public_token: string
  enabled: boolean
  display_name: string
  blood_group: string
  allergies: string
  emergency_conditions: string
  current_medicines: Array<{
    name: string
    dosage?: string
    frequency?: string
  }>
  emergency_contact_name: string
  emergency_contact_phone: string
  important_notes: string
  visible_fields: {
    blood_group: boolean
    allergies: boolean
    emergency_conditions: boolean
    current_medicines: boolean
    emergency_contact: boolean
    important_notes: boolean
  }
  created_at: string
  updated_at: string
}

export interface PublicEmergencyCard {
  title: string
  display_name: string
  last_updated: string
  disclaimer: string
  blood_group?: string
  allergies?: string
  emergency_conditions?: string
  current_medicines?: Array<{
    name: string
    dosage?: string
    frequency?: string
  }>
  emergency_contact_name?: string
  emergency_contact_phone?: string
  important_notes?: string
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

export async function fetchEmergencyCard(memberId: string): Promise<DbEmergencyCard> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/emergency/card/${encodeURIComponent(memberId)}`, { headers })
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error(errBody.detail || 'Failed to fetch emergency health card')
  }
  return await res.json()
}

export async function updateEmergencyCard(cardId: string, updates: Partial<DbEmergencyCard>): Promise<DbEmergencyCard> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/emergency/card/${encodeURIComponent(cardId)}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(updates),
  })
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error(errBody.detail || 'Failed to update emergency health card')
  }
  return await res.json()
}

export async function revokeEmergencyCardToken(cardId: string): Promise<DbEmergencyCard> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/emergency/card/${encodeURIComponent(cardId)}/revoke`, {
    method: 'POST',
    headers,
  })
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error(errBody.detail || 'Failed to revoke QR token')
  }
  return await res.json()
}

export async function fetchPublicEmergencyCard(publicToken: string): Promise<PublicEmergencyCard> {
  const res = await fetch(`${API_BASE_URL}/api/emergency/public/${encodeURIComponent(publicToken)}`)
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error(errBody.detail || 'Emergency card unavailable or disabled')
  }
  return await res.json()
}
