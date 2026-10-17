import { supabase } from '@/lib/supabase'

export type TimelineEventType =
  | 'DOCUMENT'
  | 'TEST_RESULT'
  | 'FINDING'
  | 'MEDICINE_STARTED'
  | 'MEDICINE_CONFIRMED'
  | 'MEDICINE_CHANGED'
  | 'MEDICINE_COMPLETED'
  | 'MEDICINE_STOPPED'
  | 'PRESCRIPTION'
  | 'DOCTOR_INSTRUCTION'
  | 'FOLLOW_UP'
  | 'INTERACTION_CHECK'

export interface TimelineEvent {
  id: string
  memberId: string
  eventType: TimelineEventType
  eventDate: string | null
  displayDate: string
  title: string
  description: string
  sourceReportId: string | null
  sourcePageNumber: number | null
  sourceText: string | null
  confidence: number | null
  uncertain: boolean
  aiExplanation: string | null
  metadata: Record<string, unknown>
  createdAt: string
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

export async function fetchMemberTimeline(
  memberId: string,
  eventType?: string,
  sortOrder: 'desc' | 'asc' = 'desc'
): Promise<TimelineEvent[]> {
  try {
    const headers = await getAuthHeader()
    let url = `${API_BASE_URL}/api/timeline?member_id=${encodeURIComponent(memberId)}&sort_order=${sortOrder}`
    if (eventType && eventType !== 'ALL') {
      url += `&event_type=${encodeURIComponent(eventType)}`
    }

    const res = await fetch(url, { headers })
    if (!res.ok) {
      console.warn('Failed to fetch timeline from backend API')
      return []
    }
    const data = await res.json()
    return data.data || []
  } catch (err) {
    console.error('Error fetching member timeline:', err)
    return []
  }
}
