import { supabase } from '@/lib/supabase'

export interface ChatMessageItem {
  role: 'user' | 'assistant'
  content: string
}

export interface GroundingSource {
  title?: string
  url?: string
}

export interface AIChatRequest {
  family_member_id: string
  message: string
  language?: string
  history?: ChatMessageItem[]
  enable_search_grounding?: boolean
}

export interface AIChatResponse {
  response_text: string
  sources_used: Array<{
    report_id?: string
    page_number?: number
    source_text?: string
    label?: string
  }>
  grounding_sources?: GroundingSource[]
  uncertain_information: string[]
  provider_used: string
  is_fallback: boolean
  grounded_search_used?: boolean
  language: string
  latency_ms?: number | null
  disclaimer: string
  generated_at: string
}

export interface AIHealthStatus {
  provider_name: string
  base_url: string
  model_name: string
  online: boolean
  is_cloud?: boolean
  configured?: boolean
  capabilities: {
    text: boolean
    structured_output: boolean
    vision: boolean
    embeddings?: boolean
    search_grounding?: boolean
  }
  detail: string
  latency_ms?: number | null
  last_error_category?: string | null
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_FASTAPI_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:8080'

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

export async function fetchAiHealth(): Promise<AIHealthStatus | null> {
  try {
    const res = await fetch('/api/ai/diagnostics')
    if (res.ok) {
      const list = await res.json()
      return list.find((p: AIHealthStatus) => p.online) || list[0] || null
    }
  } catch {
    // Fallback to FastAPI
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/ai/health`)
    if (!res.ok) return null
    return await res.json()
  } catch (err) {
    console.error('Error fetching AI health status:', err)
    return null
  }
}

export async function fetchAllAiProviders(): Promise<AIHealthStatus[]> {
  try {
    const res = await fetch('/api/ai/diagnostics')
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data) && data.length > 0) return data
    }
  } catch {
    // Fallback to FastAPI
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/ai/providers`)
    if (!res.ok) return []
    return await res.json()
  } catch (err) {
    console.error('Error fetching AI providers:', err)
    return []
  }
}

export async function testAiProviderConnections(): Promise<AIHealthStatus[]> {
  try {
    const res = await fetch('/api/ai/diagnostics', { method: 'POST' })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data) && data.length > 0) return data
    }
  } catch {
    // Fallback to FastAPI
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/ai/providers/test`, {
      method: 'POST',
    })
    if (!res.ok) return []
    return await res.json()
  } catch (err) {
    console.error('Error testing AI provider connections:', err)
    return []
  }
}

export async function sendAiChatMessage(request: AIChatRequest): Promise<AIChatResponse> {
  const headers = await getAuthHeader()

  // 1. Next.js App Router API endpoint (works natively on Vercel and local)
  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify(request),
    })

    if (res.ok) {
      return await res.json()
    }
  } catch (clientErr) {
    console.warn('Next.js /api/ai/chat unavailable, attempting backend proxy:', clientErr)
  }

  // 2. Fallback to local FastAPI if reachable
  const res = await fetch(`${API_BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify(request),
  })

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    const msg = errBody.detail || `Server returned ${res.status}`
    throw new Error(msg)
  }

  return await res.json()
}
