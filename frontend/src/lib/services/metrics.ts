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
  // 1. Try backend API first if running
  try {
    const headers = await getAuthHeader()
    const res = await fetch(`${API_BASE_URL}/api/metrics/names?member_id=${encodeURIComponent(memberId)}`, { headers })
    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data.data) && data.data.length > 0) {
        return data.data
      }
    }
  } catch {
    // Proceed to direct Supabase fallback
  }

  // 2. Direct Supabase fallback (works on Vercel without local backend)
  try {
    const { data: dbMetrics } = await supabase
      .from('health_metrics')
      .select('metric_name')
      .eq('member_id', memberId)

    if (dbMetrics && dbMetrics.length > 0) {
      const names = Array.from(new Set(dbMetrics.map((m) => m.metric_name))).filter(Boolean) as string[]
      if (names.length > 0) return names
    }
  } catch (err) {
    console.warn('Direct Supabase fetchAvailableMetricNames error:', err)
  }

  return []
}

export async function fetchMetricTrend(memberId: string, metricName: string): Promise<MetricTrendSummary | null> {
  // 1. Try backend API first if running
  try {
    const headers = await getAuthHeader()
    const url = `${API_BASE_URL}/api/metrics/trend?member_id=${encodeURIComponent(memberId)}&metric_name=${encodeURIComponent(metricName)}`
    const res = await fetch(url, { headers })
    if (res.ok) {
      const data = await res.json()
      if (data.data) return data.data
    }
  } catch {
    // Proceed to direct Supabase fallback
  }

  // 2. Direct Supabase fallback
  try {
    const { data: dbRows, error } = await supabase
      .from('health_metrics')
      .select('*')
      .eq('member_id', memberId)
      .eq('metric_name', metricName)
      .order('test_date', { ascending: true })

    if (error || !dbRows || dbRows.length === 0) {
      return null
    }

    const chartSeries: ChartSeriesPoint[] = []
    const history: HealthMetricItem[] = []

    dbRows.forEach((row) => {
      const val = row.metric_value || ''
      const dateStr = row.test_date || (row.created_at ? new Date(row.created_at).toLocaleDateString() : 'Recorded')
      const isBp = val.includes('/')
      const numVal = parseFloat(val)

      if (isBp) {
        const parts = val.split('/')
        chartSeries.push({
          date: dateStr,
          systolic: parseFloat(parts[0]) || undefined,
          diastolic: parseFloat(parts[1]) || undefined,
          displayValue: `${val} ${row.metric_unit || ''}`.trim(),
        })
      } else {
        chartSeries.push({
          date: dateStr,
          value: isNaN(numVal) ? undefined : numVal,
          displayValue: `${val} ${row.metric_unit || ''}`.trim(),
        })
      }

      history.push({
        id: row.id,
        memberId: row.member_id,
        metricName: row.metric_name,
        value: row.metric_value,
        unit: row.metric_unit || '',
        referenceRange:
          row.normal_min !== null && row.normal_max !== null
            ? `${row.normal_min} - ${row.normal_max} ${row.metric_unit || ''}`
            : null,
        displayDate: dateStr,
        uncertain: false,
        createdAt: row.created_at,
      })
    })

    const lastPoint = chartSeries[chartSeries.length - 1]
    const prevPoint = chartSeries.length > 1 ? chartSeries[chartSeries.length - 2] : null

    return {
      metricName,
      unit: dbRows[0]?.metric_unit || '',
      latestValue: lastPoint?.displayValue || null,
      previousValue: prevPoint?.displayValue || null,
      absoluteChange: null,
      percentageChange: null,
      direction: prevPoint ? 'UNCHANGED' : 'NO_PREVIOUS_VALUE_AVAILABLE',
      referenceRange:
        dbRows[0]?.normal_min !== null && dbRows[0]?.normal_max !== null
          ? `${dbRows[0].normal_min} - ${dbRows[0].normal_max} ${dbRows[0].metric_unit || ''}`
          : null,
      chartSeries,
      history,
    }
  } catch (err) {
    console.error('Direct Supabase fetchMetricTrend error:', err)
    return null
  }
}

export async function recordHealthMetric(params: {
  memberId: string
  metricName: string
  metricValue: string
  metricUnit?: string
  normalMin?: number
  normalMax?: number
  testDate?: string
}): Promise<HealthMetricItem> {
  const { memberId, metricName, metricValue, metricUnit, normalMin, normalMax, testDate } = params

  if (!memberId) throw new Error('Family member is required')
  if (!metricName.trim()) throw new Error('Metric name is required')
  if (!metricValue.trim()) throw new Error('Metric value is required')

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('User not authenticated')

  const insertData = {
    member_id: memberId,
    metric_name: metricName.trim(),
    metric_value: metricValue.trim(),
    metric_unit: metricUnit?.trim() || '',
    normal_min: normalMin ?? null,
    normal_max: normalMax ?? null,
    test_date: testDate || new Date().toISOString().split('T')[0],
  }

  const { data, error } = await supabase
    .from('health_metrics')
    .insert([insertData])
    .select()
    .single()

  if (error || !data) {
    throw new Error(`Failed to record vital: ${error?.message || 'Database error'}`)
  }

  return {
    id: data.id,
    memberId: data.member_id,
    metricName: data.metric_name,
    value: data.metric_value,
    unit: data.metric_unit || '',
    referenceRange:
      data.normal_min !== null && data.normal_max !== null
        ? `${data.normal_min} - ${data.normal_max} ${data.metric_unit || ''}`
        : null,
    displayDate: data.test_date || new Date().toLocaleDateString(),
    uncertain: false,
    createdAt: data.created_at,
  }
}
