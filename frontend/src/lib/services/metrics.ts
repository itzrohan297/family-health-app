import { supabase } from '@/lib/supabase'

export interface HealthMetricItem {
  id: string
  memberId: string
  metricName: string
  value: string
  unit: string
  referenceRange?: string | null
  statusFlag?: string | null
  measurementDate?: string | null
  displayDate: string
  sourceReportId?: string | null
  sourcePageNumber?: number | null
  sourceText?: string | null
  confidence?: number | null
  uncertain: boolean
  createdAt?: string
}

export interface ChartSeriesPoint {
  date: string
  value?: number
  systolic?: number
  diastolic?: number
  displayValue: string
}

export interface MetricTrendSummary {
  metricName: string
  unit: string
  latestValue: number | string | null
  previousValue: number | string | null
  absoluteChange: number | null
  percentageChange: number | null
  direction: 'INCREASED' | 'DECREASED' | 'UNCHANGED' | 'NO_PREVIOUS_VALUE_AVAILABLE' | 'INCOMPATIBLE_UNITS' | 'COMPOSITE_VALUE'
  referenceRange: string | null
  chartSeries: ChartSeriesPoint[]
  history: HealthMetricItem[]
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

export async function fetchAvailableMetricNames(memberId: string): Promise<string[]> {
  try {
    const headers = await getAuthHeader()
    const res = await fetch(`${API_BASE_URL}/api/metrics/names?member_id=${encodeURIComponent(memberId)}`, { headers })
    if (!res.ok) {
      return []
    }
    const data = await res.json()
    return data.data || []
  } catch (err) {
    console.error('Error fetching metric names:', err)
    return []
  }
}

export async function fetchMetricTrend(memberId: string, metricName: string): Promise<MetricTrendSummary | null> {
  try {
    const headers = await getAuthHeader()
    const url = `${API_BASE_URL}/api/metrics/trend?member_id=${encodeURIComponent(memberId)}&metric_name=${encodeURIComponent(metricName)}`
    const res = await fetch(url, { headers })
    if (!res.ok) {
      return null
    }
    const data = await res.json()
    return data.data || null
  } catch (err) {
    console.error('Error fetching metric trend:', err)
    return null
  }
}
