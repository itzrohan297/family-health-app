import { supabase } from '@/lib/supabase'

export interface DrugInteractionCheckItem {
  id: string
  user_id: string
  family_member_id: string
  medicine_a_id?: string
  medicine_b_id?: string
  medicine_a_name: string
  medicine_b_name: string
  normalized_drug_a?: string | null
  normalized_drug_b?: string | null
  status: 'documented_interaction' | 'no_documented_interaction_found' | 'unable_to_verify' | 'normalization_uncertain'
  interaction_found: boolean
  evidence: string
  source: string
  source_url?: string | null
  source_section?: string | null
  source_version?: string | null
  confidence?: number
  disclaimer: string
  checked_at: string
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

export async function fetchMemberInteractions(memberId: string): Promise<DrugInteractionCheckItem[]> {
  try {
    const headers = await getAuthHeader()
    const res = await fetch(`${API_BASE_URL}/api/medicines/interactions/${encodeURIComponent(memberId)}`, { headers })
    if (!res.ok) {
      return []
    }
    const data = await res.json()
    return data.data || []
  } catch (err) {
    console.error('Error fetching drug interaction checks:', err)
    return []
  }
}

export async function triggerMemberInteractionCheck(memberId: string): Promise<DrugInteractionCheckItem[]> {
  const headers = await getAuthHeader()
  const res = await fetch(`${API_BASE_URL}/api/medicines/interactions/check`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ member_id: memberId }),
  })

  if (!res.ok) {
    throw new Error('Failed to run drug interaction safety check')
  }

  const data = await res.json()
  return data.data || []
}
