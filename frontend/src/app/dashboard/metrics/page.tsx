'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Activity,
  User,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  FileText,
  ExternalLink,
  ShieldCheck,
  HelpCircle,
  BarChart3,
  TrendingUp,
  ArrowLeft,
  Plus,
  AlertTriangle,
  Heart,
  Droplets,
  Info,
  Camera,
} from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { supabase } from '@/lib/supabase'
import { DashboardHeader } from '@/components/DashboardHeader'
import { LogVitalModal } from '@/components/LogVitalModal'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { FamilyMember } from '@/lib/mock-data'
import {
  MetricTrendSummary,
  fetchAvailableMetricNames,
  fetchMetricTrend,
} from '@/lib/services/metrics'

interface AhaBpCategory {
  category: 'Normal' | 'Elevated' | 'Stage 1 Hypertension' | 'Stage 2 Hypertension' | 'Hypertensive Crisis'
  color: string
  bg: string
  border: string
  advice: string
  isCrisis: boolean
}

function evaluateAhaBp(systolic: number, diastolic: number): AhaBpCategory {
  if (systolic > 180 || diastolic > 120) {
    return {
      category: 'Hypertensive Crisis',
      color: 'text-rose-700 dark:text-rose-300',
      bg: 'bg-rose-50 dark:bg-rose-950/60',
      border: 'border-rose-300 dark:border-rose-900',
      advice: 'Urgent Medical Attention Required: Readings exceeding 180 systolic or 120 diastolic require immediate professional evaluation. If accompanied by chest pain, shortness of breath, back pain, or numbness, call 108 / 112 immediately.',
      isCrisis: true,
    }
  }
  if (systolic >= 140 || diastolic >= 90) {
    return {
      category: 'Stage 2 Hypertension',
      color: 'text-orange-700 dark:text-orange-300',
      bg: 'bg-orange-50 dark:bg-orange-950/60',
      border: 'border-orange-300 dark:border-orange-900',
      advice: 'AHA guidelines recommend discussing treatment options, sodium restriction, and regular monitoring with your physician.',
      isCrisis: false,
    }
  }
  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    return {
      category: 'Stage 1 Hypertension',
      color: 'text-amber-700 dark:text-amber-300',
      bg: 'bg-amber-50 dark:bg-amber-950/60',
      border: 'border-amber-300 dark:border-amber-900',
      advice: 'Stage 1 Range per AHA guidelines. Lifestyle adjustments (diet, physical activity, stress reduction) are recommended.',
      isCrisis: false,
    }
  }
  if (systolic >= 120 && systolic <= 129 && diastolic < 80) {
    return {
      category: 'Elevated',
      color: 'text-yellow-700 dark:text-yellow-300',
      bg: 'bg-yellow-50 dark:bg-yellow-950/60',
      border: 'border-yellow-300 dark:border-yellow-900',
      advice: 'Elevated systolic pressure with normal diastolic. Healthy lifestyle choices help prevent progressive hypertension.',
      isCrisis: false,
    }
  }
  return {
    category: 'Normal',
    color: 'text-[#006241] dark:text-[#9FE870]',
    bg: 'bg-[#E3FAF2] dark:bg-[#123F3A]/40',
    border: 'border-[#006241]/20',
    advice: 'Optimal Blood Pressure (<120/<80 mmHg) per AHA clinical guidelines. Continue maintaining heart-healthy habits.',
    isCrisis: false,
  }
}

interface AdaGlucoseCategory {
  category: 'Normal' | 'Pre-diabetes' | 'Elevated / Diabetic Range' | 'Hypoglycemia Alert'
  color: string
  bg: string
  border: string
  advice: string
  isHypo: boolean
}

function evaluateAdaGlucose(val: number, context: 'Fasting' | 'Post-Meal' | 'Random'): AdaGlucoseCategory {
  if (val < 70) {
    return {
      category: 'Hypoglycemia Alert',
      color: 'text-rose-700 dark:text-rose-300',
      bg: 'bg-rose-50 dark:bg-rose-950/60',
      border: 'border-rose-300 dark:border-rose-900',
      advice: 'Hypoglycemia (<70 mg/dL): Apply the "Rule of 15" — consume 15-20g fast-acting sugar (e.g. 1/2 cup fruit juice or 3-4 glucose tablets). Re-test in 15 minutes. Call 108 / 112 if symptoms or confusion worsen.',
      isHypo: true,
    }
  }
  if (context === 'Fasting') {
    if (val < 100) {
      return {
        category: 'Normal',
        color: 'text-[#006241] dark:text-[#9FE870]',
        bg: 'bg-[#E3FAF2] dark:bg-[#123F3A]/40',
        border: 'border-[#006241]/20',
        advice: 'Normal fasting blood sugar per ADA guidelines (70–99 mg/dL).',
        isHypo: false,
      }
    }
    if (val <= 125) {
      return {
        category: 'Pre-diabetes',
        color: 'text-amber-700 dark:text-amber-300',
        bg: 'bg-amber-50 dark:bg-amber-950/60',
        border: 'border-amber-300 dark:border-amber-900',
        advice: 'Impaired fasting glucose (100–125 mg/dL). Discuss lifestyle and nutrition interventions with your doctor.',
        isHypo: false,
      }
    }
    return {
      category: 'Elevated / Diabetic Range',
      color: 'text-orange-700 dark:text-orange-300',
      bg: 'bg-orange-50 dark:bg-orange-950/60',
      border: 'border-orange-300 dark:border-orange-900',
      advice: 'Fasting blood glucose ≥126 mg/dL. Consult your physician for medical guidance and diagnostic confirmation.',
      isHypo: false,
    }
  }
  // Post-meal or Random
  if (val < 140) {
    return {
      category: 'Normal',
      color: 'text-[#006241] dark:text-[#9FE870]',
      bg: 'bg-[#E3FAF2] dark:bg-[#123F3A]/40',
      border: 'border-[#006241]/20',
      advice: 'Normal 2-hour postprandial glucose per ADA guidelines (<140 mg/dL).',
      isHypo: false,
    }
  }
  if (val <= 199) {
    return {
      category: 'Pre-diabetes',
      color: 'text-amber-700 dark:text-amber-300',
      bg: 'bg-amber-50 dark:bg-amber-950/60',
      border: 'border-amber-300 dark:border-amber-900',
      advice: 'Impaired glucose tolerance (140–199 mg/dL). Consider carbohydrate management and active routine.',
      isHypo: false,
    }
  }
  return {
    category: 'Elevated / Diabetic Range',
    color: 'text-orange-700 dark:text-orange-300',
    bg: 'bg-orange-50 dark:bg-orange-950/60',
    border: 'border-orange-300 dark:border-orange-900',
    advice: 'Post-meal blood glucose ≥200 mg/dL. Clinical evaluation and review of medication or diet advised.',
    isHypo: false,
  }
}

export default function HealthMetricsPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<string>('')

  const [availableMetrics, setAvailableMetrics] = useState<string[]>([])
  const [selectedMetricName, setSelectedMetricName] = useState<string>('')

  const [trendSummary, setTrendSummary] = useState<MetricTrendSummary | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isLogModalOpen, setIsLogModalOpen] = useState<boolean>(false)

  const reloadMetrics = (memberId: string) => {
    if (!memberId) return
    setIsLoading(true)
    fetchAvailableMetricNames(memberId)
      .then((names) => {
        setAvailableMetrics(names)
        if (names.length > 0) {
          setSelectedMetricName((prev) => (names.includes(prev) ? prev : names[0]))
        } else {
          setSelectedMetricName('')
          setTrendSummary(null)
          setIsLoading(false)
        }
      })
      .catch((err) => {
        console.error('Error fetching metrics:', err)
        setIsLoading(false)
      })
  }

  // Load user & family members
  useEffect(() => {
    let isMounted = true
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user && isMounted) {
        setUserEmail(user.email || null)
      }
    })
    fetchFamilyMembers()
      .then((data) => {
        if (isMounted) {
          setMembers(data)
          if (data.length > 0) {
            setSelectedMemberId(data[0].id)
          }
        }
      })
      .catch((err) => {
        console.error('Error loading family members:', err)
      })
    return () => {
      isMounted = false
    }
  }, [])

  // Load available metric names when selected member changes
  useEffect(() => {
    let isMounted = true
    if (!selectedMemberId) return

    fetchAvailableMetricNames(selectedMemberId)
      .then((names) => {
        if (isMounted) {
          setAvailableMetrics(names)
          if (names.length > 0) {
            setSelectedMetricName(names[0])
          } else if (process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
            const mockNames = ['Blood Pressure', 'Fasting Blood Glucose', 'Heart Rate']
            setAvailableMetrics(mockNames)
            setSelectedMetricName('Blood Pressure')
          } else {
            setSelectedMetricName('')
            setTrendSummary(null)
            setIsLoading(false)
          }
        }
      })
      .catch((err) => {
        console.error('Error fetching metrics:', err)
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [selectedMemberId])

  // Load metric trend data when selected metric changes
  useEffect(() => {
    let isMounted = true
    if (!selectedMemberId || !selectedMetricName) {
      return
    }

    fetchMetricTrend(selectedMemberId, selectedMetricName)
      .then((summary) => {
        if (isMounted) {
          let res = summary
          if (!res && process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
            res = {
              metricName: selectedMetricName,
              unit: selectedMetricName.includes('Pressure') ? 'mmHg' : selectedMetricName.includes('Glucose') ? 'mg/dL' : 'bpm',
              chartSeries: [
                { date: '2026-10-01', value: 124, systolic: 124, diastolic: 82, displayValue: '124/82' },
                { date: '2026-10-08', value: 122, systolic: 122, diastolic: 80, displayValue: '122/80' },
                { date: '2026-10-15', value: 120, systolic: 120, diastolic: 78, displayValue: '120/78' },
                { date: '2026-10-22', value: 118, systolic: 118, diastolic: 76, displayValue: '118/76' },
                { date: '2026-10-29', value: 120, systolic: 120, diastolic: 80, displayValue: '120/80' },
              ],
              latestValue: '120/80',
              previousValue: '118/76',
              direction: 'UNCHANGED',
              absoluteChange: 0,
              percentageChange: 0,
              referenceRange: '90–120 / 60–80 mmHg',
              history: [],
            }
          }
          setTrendSummary(res)
          setIsLoading(false)
        }
      })
      .catch((err) => {
        console.error('Error fetching trend:', err)
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [selectedMemberId, selectedMetricName])

  const selectedMemberName = members.find((m) => m.id === selectedMemberId)?.name || 'Family Member'

  const isBloodPressure =
    Boolean(trendSummary?.metricName.toLowerCase().includes('pressure')) ||
    trendSummary?.direction === 'COMPOSITE_VALUE'

  const isGlucose = Boolean(trendSummary?.metricName.toLowerCase().includes('glucose'))

  // Evaluate AHA BP for latest reading
  let ahaBp: AhaBpCategory | null = null
  let latestSystolic: number | undefined
  let latestDiastolic: number | undefined
  if (isBloodPressure && trendSummary && trendSummary.chartSeries.length > 0) {
    const lastPoint = trendSummary.chartSeries[trendSummary.chartSeries.length - 1]
    if (lastPoint.systolic && lastPoint.diastolic) {
      latestSystolic = lastPoint.systolic
      latestDiastolic = lastPoint.diastolic
      ahaBp = evaluateAhaBp(lastPoint.systolic, lastPoint.diastolic)
    }
  }

  // Evaluate ADA Glucose for latest reading
  let adaGlucose: AdaGlucoseCategory | null = null
  let latestGlucoseVal: number | undefined
  if (isGlucose && trendSummary && trendSummary.chartSeries.length > 0) {
    const lastPoint = trendSummary.chartSeries[trendSummary.chartSeries.length - 1]
    const val = typeof lastPoint.value === 'number' ? lastPoint.value : parseFloat(String(trendSummary.latestValue))
    if (!isNaN(val)) {
      latestGlucoseVal = val
      const isPostMeal = trendSummary.metricName.toLowerCase().includes('post')
      const isFasting = trendSummary.metricName.toLowerCase().includes('fasting')
      const context = isPostMeal ? 'Post-Meal' : isFasting ? 'Fasting' : 'Random'
      adaGlucose = evaluateAdaGlucose(val, context)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F1E8] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-[#F5F5F7] flex flex-col font-sans">
      <DashboardHeader userEmail={userEmail} />

      {/* Sub Header Navigation Bar */}
      <div className="border-b border-[#E1DCD3] dark:border-white/10 bg-white/80 dark:bg-[#16332E]/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8 text-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-semibold text-[#64666A] hover:text-[#006241] dark:hover:text-[#9FE870] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Family Sanctuary</span>
            </Link>
            <span className="text-[#E1DCD3] dark:text-white/20">•</span>
            <span className="font-bold text-[#006241] dark:text-[#9FE870] flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5" />
              Health Metrics &amp; Trends
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[#64666A] dark:text-[#868685] text-[11px] font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-[#006241] dark:text-[#9FE870]" />
            <span>Traceable Extraction Vault</span>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-12 space-y-6">
        {/* Top Banner Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-6 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-[#E3FAF2] dark:bg-[#123F3A] rounded-2xl text-[#006241] dark:text-[#9FE870]">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1D1D1F] dark:text-white tracking-tight">
                Health Metrics &amp; Trend Analysis
              </h1>
            </div>
            <p className="text-xs text-[#64666A] dark:text-[#868685] max-w-2xl pl-11">
              Historical medical measurement trends, exact units, AHA/ADA clinical reference ranges, and source document traceability.
            </p>
          </div>

          {/* Member & Metric Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Member Dropdown */}
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64666A]" />
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="pl-9 pr-8 py-2 bg-[#F6F5F4] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-white text-xs font-semibold rounded-full border border-[#E1DCD3] dark:border-white/10 focus:ring-2 focus:ring-[#006241] outline-none cursor-pointer"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.relationship})
                  </option>
                ))}
              </select>
            </div>

            {/* Metric Dropdown */}
            {availableMetrics.length > 0 && (
              <div className="relative">
                <BarChart3 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#006241]" />
                <select
                  value={selectedMetricName}
                  onChange={(e) => setSelectedMetricName(e.target.value)}
                  className="pl-9 pr-8 py-2 bg-[#E3FAF2] dark:bg-[#123F3A] text-[#006241] dark:text-[#9FE870] text-xs font-semibold rounded-full border border-[#006241]/20 focus:ring-2 focus:ring-[#006241] outline-none cursor-pointer"
                >
                  {availableMetrics.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Log Vital Button */}
            <button
              type="button"
              onClick={() => setIsLogModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-full bg-[#006241] hover:bg-[#123F3A] text-white shadow-sm active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#9FE870]" />
              <span>Log Vital</span>
            </button>
          </div>
        </div>

        {/* Quick Metric Navigation Chips */}
        {availableMetrics.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 text-xs">
            <span className="text-[#64666A] dark:text-[#868685] font-semibold text-[11px] shrink-0">
              Quick Filter:
            </span>
            {availableMetrics.map((name) => {
              const isSelected = selectedMetricName === name
              const isBp = name.toLowerCase().includes('pressure')
              const isGlucose = name.toLowerCase().includes('glucose')
              const isHeart = name.toLowerCase().includes('heart') || name.toLowerCase().includes('pulse')
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedMetricName(name)}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-semibold shrink-0 transition-all active:scale-95 cursor-pointer ${
                    isSelected
                      ? 'bg-[#006241] text-white shadow-sm'
                      : 'bg-white dark:bg-[#16332E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E1DCD3] dark:border-white/10 hover:border-[#006241]/40'
                  }`}
                >
                  {isBp ? (
                    <Heart className={`w-3.5 h-3.5 ${isSelected ? 'text-[#DDF2E8]' : 'text-rose-500'}`} />
                  ) : isGlucose ? (
                    <Droplets className={`w-3.5 h-3.5 ${isSelected ? 'text-[#DDF2E8]' : 'text-amber-500'}`} />
                  ) : isHeart ? (
                    <Activity className={`w-3.5 h-3.5 ${isSelected ? 'text-[#DDF2E8]' : 'text-emerald-500'}`} />
                  ) : (
                    <BarChart3 className="w-3.5 h-3.5 text-[#237C70]" />
                  )}
                  <span>{name}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Safety Notice */}
        <div className="bg-[#DDF2E8]/60 dark:bg-[#193833]/40 border border-[#237C70]/20 rounded-2xl p-4 flex items-start space-x-3">
          <ShieldCheck className="w-5 h-5 text-[#237C70] dark:text-[#38A394] shrink-0 mt-0.5" />
          <div className="text-xs text-[#123F3A] dark:text-[#DDF2E8]">
            <strong className="font-semibold">Neutral Clinical Presentation:</strong> Trend curves and percentage changes represent raw mathematical comparisons between documented entries. They do not constitute an autonomous medical diagnosis. Always consult a licensed healthcare professional for clinical decisions.
          </div>
        </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="py-16 text-center text-[#64666A] dark:text-[#868685] animate-pulse">
          Loading health metrics &amp; historical trend charts for {selectedMemberName}...
        </div>
      ) : availableMetrics.length === 0 ? (
        <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 rounded-2xl p-12 text-center space-y-3 shadow-sm">
          <Activity className="w-10 h-10 text-[#64666A] dark:text-[#868685] mx-auto opacity-60" />
          <h3 className="text-lg font-bold text-[#1D1D1F] dark:text-white">
            No Extracted Health Metrics Available
          </h3>
          <p className="text-sm text-[#64666A] dark:text-[#868685] max-w-md mx-auto">
            Upload medical report PDFs or images to extract lab test results, blood pressure, and diagnostic metrics automatically.
          </p>
        </div>
      ) : trendSummary ? (
        <div className="space-y-6">
          {/* Critical Clinical Alerts (Crisis or Hypoglycemia) */}
          {ahaBp?.isCrisis && (
            <div className="rounded-2xl border-2 border-rose-500 bg-rose-50 dark:bg-rose-950/70 p-5 sm:p-6 text-rose-900 dark:text-rose-200 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pulse">
              <div className="flex items-start space-x-3.5">
                <div className="p-2.5 bg-rose-500 text-white rounded-2xl shrink-0 mt-0.5">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-extrabold tracking-tight">
                    🚨 AHA Hypertensive Crisis Alert ({latestSystolic}/{latestDiastolic} mmHg)
                  </h4>
                  <p className="text-xs sm:text-sm text-rose-800 dark:text-rose-300 leading-relaxed max-w-2xl">
                    {ahaBp.advice}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="tel:108"
                  className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-xs shadow-md transition-transform inline-flex items-center gap-1.5"
                >
                  <span>Call 108 (India)</span>
                </a>
                <a
                  href="tel:112"
                  className="px-5 py-2.5 rounded-full bg-rose-800 hover:bg-rose-900 active:scale-[0.98] text-white font-bold text-xs shadow-md transition-transform inline-flex items-center gap-1.5"
                >
                  <span>Call 112 (National)</span>
                </a>
              </div>
            </div>
          )}

          {adaGlucose?.isHypo && (
            <div className="rounded-2xl border-2 border-amber-500 bg-amber-50 dark:bg-amber-950/70 p-5 sm:p-6 text-amber-900 dark:text-amber-200 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start space-x-3.5">
                <div className="p-2.5 bg-amber-500 text-white rounded-2xl shrink-0 mt-0.5">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-extrabold tracking-tight">
                    ⚠️ Acute Hypoglycemia Alert ({latestGlucoseVal} mg/dL)
                  </h4>
                  <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300 leading-relaxed max-w-2xl">
                    {adaGlucose.advice}
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <a
                  href="tel:108"
                  className="px-5 py-2.5 rounded-full bg-amber-600 hover:bg-amber-700 active:scale-[0.98] text-white font-bold text-xs shadow-md transition-transform inline-flex items-center gap-1.5"
                >
                  <span>Emergency Helpline 108</span>
                </a>
              </div>
            </div>
          )}

          {/* Stat Cards Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Latest Value + Clinical Category */}
            <div className="bg-white dark:bg-[#16332E] p-5 rounded-2xl border border-[#E1DCD3] dark:border-white/10 shadow-sm transition-shadow space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#64666A] dark:text-[#868685] uppercase tracking-wider block">
                  Latest Measurement
                </span>
                {ahaBp && (
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${ahaBp.bg} ${ahaBp.color} ${ahaBp.border}`}
                  >
                    {ahaBp.category}
                  </span>
                )}
                {adaGlucose && (
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${adaGlucose.bg} ${adaGlucose.color} ${adaGlucose.border}`}
                  >
                    {adaGlucose.category}
                  </span>
                )}
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-[#1D1D1F] dark:text-white">
                  {trendSummary.latestValue !== null ? String(trendSummary.latestValue) : 'N/A'}
                </span>
                <span className="text-xs font-semibold text-[#64666A] dark:text-[#868685]">
                  {trendSummary.unit}
                </span>
              </div>
              {trendSummary.referenceRange ? (
                <div className="text-xs text-[#64666A] dark:text-[#868685] pt-1">
                  Documented Ref: {trendSummary.referenceRange}
                </div>
              ) : ahaBp ? (
                <div className="text-[11px] text-[#64666A] dark:text-[#868685] pt-1">
                  AHA Target: &lt;120/&lt;80 mmHg
                </div>
              ) : adaGlucose ? (
                <div className="text-[11px] text-[#64666A] dark:text-[#868685] pt-1">
                  ADA Target: 70–99 mg/dL (Fasting)
                </div>
              ) : null}
            </div>

            {/* Card 2: Previous Value */}
            <div className="bg-white dark:bg-[#16332E] p-5 rounded-2xl border border-[#E1DCD3] dark:border-white/10 shadow-sm transition-shadow space-y-2">
              <span className="text-[11px] font-bold text-[#64666A] dark:text-[#868685] uppercase tracking-wider block">
                Previous Measurement
              </span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-[#1D1D1F] dark:text-white">
                  {trendSummary.previousValue !== null ? String(trendSummary.previousValue) : 'None'}
                </span>
                <span className="text-xs font-semibold text-[#64666A] dark:text-[#868685]">
                  {trendSummary.unit}
                </span>
              </div>
              <div className="text-xs text-[#64666A] dark:text-[#868685] pt-1">
                {trendSummary.history.length > 1 ? `Based on ${trendSummary.history.length} data points` : 'First recorded entry'}
              </div>
            </div>

            {/* Card 3: Absolute & Pct Change */}
            <div className="bg-white dark:bg-[#16332E] p-5 rounded-2xl border border-[#E1DCD3] dark:border-white/10 shadow-sm transition-shadow space-y-2">
              <span className="text-[11px] font-bold text-[#64666A] dark:text-[#868685] uppercase tracking-wider block">
                Documented Change
              </span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-[#1D1D1F] dark:text-white">
                  {trendSummary.absoluteChange !== null
                    ? `${trendSummary.absoluteChange > 0 ? '+' : ''}${trendSummary.absoluteChange}`
                    : 'N/A'}
                </span>
                <span className="text-xs font-semibold text-[#64666A] dark:text-[#868685]">
                  {trendSummary.unit}
                </span>
              </div>
              {trendSummary.percentageChange !== null && (
                <div className="text-xs font-semibold text-[#006241] dark:text-[#9FE870] pt-1">
                  {trendSummary.percentageChange > 0 ? '+' : ''}{trendSummary.percentageChange}% change
                </div>
              )}
            </div>

            {/* Card 4: Direction */}
            <div className="bg-white dark:bg-[#16332E] p-5 rounded-2xl border border-[#E1DCD3] dark:border-white/10 shadow-sm transition-shadow space-y-2">
              <span className="text-[11px] font-bold text-[#64666A] dark:text-[#868685] uppercase tracking-wider block">
                Mathematical Trend
              </span>
              <div className="pt-1">
                {trendSummary.direction === 'INCREASED' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-[#FFF7D6] dark:bg-amber-950/60 text-[#B86700] dark:text-amber-300 font-bold text-xs rounded-full border border-amber-200/50">
                    <ArrowUpRight className="w-4 h-4 text-amber-600" />
                    <span>Increased</span>
                  </span>
                )}
                {trendSummary.direction === 'DECREASED' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-[#E3FAF2] dark:bg-[#123F3A] text-[#006241] dark:text-[#9FE870] font-bold text-xs rounded-full border border-[#006241]/20">
                    <ArrowDownRight className="w-4 h-4 text-[#237C70]" />
                    <span>Decreased</span>
                  </span>
                )}
                {trendSummary.direction === 'UNCHANGED' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-[#EEF4EF] dark:bg-[#1A3833] text-[#263633] dark:text-[#EEF4EF] font-bold text-xs rounded-full">
                    <Minus className="w-4 h-4 text-[#697873]" />
                    <span>Unchanged</span>
                  </span>
                )}
                {trendSummary.direction === 'COMPOSITE_VALUE' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-bold text-xs rounded-full">
                    <Activity className="w-4 h-4 text-teal-600" />
                    <span>Composite Value</span>
                  </span>
                )}
                {trendSummary.direction === 'NO_PREVIOUS_VALUE_AVAILABLE' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-[#EEF4EF] dark:bg-[#1A3833] text-[#697873] dark:text-[#8FA69F] font-bold text-xs rounded-full">
                    <HelpCircle className="w-4 h-4 text-[#697873]" />
                    <span>Single Entry</span>
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#697873] dark:text-[#8FA69F] pt-1">
                Direction derived from source data
              </div>
            </div>
          </div>

          {/* Recharts Visual Trend Section */}
          <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 rounded-2xl p-6 sm:p-7 space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#1D1D1F] dark:text-white">
                  {trendSummary.metricName} Trend Chart ({trendSummary.unit})
                </h3>
                <p className="text-xs text-[#64666A] dark:text-[#868685]">
                  Real extracted values plotted chronologically across medical document dates.
                </p>
              </div>

              {/* Quick Actions in chart */}
              <button
                type="button"
                onClick={() => setIsLogModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#006241]/20 bg-[#E3FAF2] dark:bg-[#123F3A] text-[#006241] dark:text-[#9FE870] font-bold text-xs hover:bg-[#c9ead9] active:scale-95 transition-all self-start sm:self-auto cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#006241]" />
                <span>Log or Scan Reading</span>
              </button>
            </div>

            {trendSummary.chartSeries.length === 0 ? (
              <div className="py-12 text-center text-[#64666A] dark:text-[#868685] text-xs">
                No numeric trend data points available for charting.
              </div>
            ) : (
              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendSummary.chartSeries}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} stroke="#64666A" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64666A' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64666A' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#123F3A',
                        borderColor: '#006241',
                        borderRadius: '1rem',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                    {trendSummary.direction === 'COMPOSITE_VALUE' ? (
                      <>
                        <Line
                          type="monotone"
                          dataKey="systolic"
                          name="Systolic (mmHg)"
                          stroke="#DC2626"
                          strokeWidth={3}
                          dot={{ r: 5 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="diastolic"
                          name="Diastolic (mmHg)"
                          stroke="#006241"
                          strokeWidth={3}
                          dot={{ r: 5 }}
                        />
                      </>
                    ) : (
                      <Line
                        type="monotone"
                        dataKey="value"
                        name={`${trendSummary.metricName} (${trendSummary.unit})`}
                        stroke="#006241"
                        strokeWidth={3}
                        dot={{ r: 6, fill: '#006241' }}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Clinical Reference Guides (AHA / ADA) */}
          {isBloodPressure && (
            <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 rounded-2xl p-6 sm:p-7 space-y-4 shadow-sm">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-rose-500" />
                <h4 className="text-base font-bold text-[#1D1D1F] dark:text-white">
                  American Heart Association (AHA) Blood Pressure Reference Guide
                </h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
                <div
                  className={`p-3 rounded-2xl border transition-all ${
                    ahaBp?.category === 'Normal'
                      ? 'bg-[#E3FAF2] dark:bg-[#123F3A]/60 border-[#006241] font-bold ring-2 ring-[#006241]/30 text-[#006241]'
                      : 'bg-[#F6F5F4] dark:bg-[#0F2420] border-[#E1DCD3] dark:border-white/10 text-[#64666A] dark:text-[#868685]'
                  }`}
                >
                  <p className="font-extrabold text-[#1D1D1F] dark:text-white">Normal</p>
                  <p className="mt-1 font-mono text-[11px]">&lt;120 and &lt;80</p>
                </div>

                <div
                  className={`p-3 rounded-2xl border transition-all ${
                    ahaBp?.category === 'Elevated'
                      ? 'bg-yellow-50 dark:bg-yellow-950/60 border-yellow-400 font-bold ring-2 ring-yellow-500/30'
                      : 'bg-[#F6F5F4] dark:bg-[#0F2420] border-[#E1DCD3] dark:border-white/10 text-[#64666A] dark:text-[#868685]'
                  }`}
                >
                  <p className="font-extrabold text-[#1D1D1F] dark:text-white">Elevated</p>
                  <p className="mt-1 font-mono text-[11px]">120–129 and &lt;80</p>
                </div>

                <div
                  className={`p-3 rounded-2xl border transition-all ${
                    ahaBp?.category === 'Stage 1 Hypertension'
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 font-bold ring-2 ring-amber-500/30'
                      : 'bg-[#F6F5F4] dark:bg-[#0F2420] border-[#E1DCD3] dark:border-white/10 text-[#64666A] dark:text-[#868685]'
                  }`}
                >
                  <p className="font-extrabold text-[#1D1D1F] dark:text-white">Stage 1 HTN</p>
                  <p className="mt-1 font-mono text-[11px]">130–139 or 80–89</p>
                </div>

                <div
                  className={`p-3 rounded-2xl border transition-all ${
                    ahaBp?.category === 'Stage 2 Hypertension'
                      ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-400 font-bold ring-2 ring-orange-500/30'
                      : 'bg-[#F6F5F4] dark:bg-[#0F2420] border-[#E1DCD3] dark:border-white/10 text-[#64666A] dark:text-[#868685]'
                  }`}
                >
                  <p className="font-extrabold text-[#1D1D1F] dark:text-white">Stage 2 HTN</p>
                  <p className="mt-1 font-mono text-[11px]">≥140 or ≥90</p>
                </div>

                <div
                  className={`p-3 rounded-2xl border transition-all ${
                    ahaBp?.category === 'Hypertensive Crisis'
                      ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 font-bold ring-2 ring-rose-500/40 text-rose-700'
                      : 'bg-[#F6F5F4] dark:bg-[#0F2420] border-[#E1DCD3] dark:border-white/10 text-[#64666A] dark:text-[#868685]'
                  }`}
                >
                  <p className="font-extrabold text-rose-700 dark:text-rose-400">Crisis</p>
                  <p className="mt-1 font-mono text-[11px]">&gt;180 and/or &gt;120</p>
                </div>
              </div>

              <div className="flex items-start gap-2 pt-1 text-[11px] text-[#64666A] dark:text-[#868685]">
                <Info className="w-4 h-4 text-[#006241] shrink-0 mt-0.5" />
                <span>
                  <strong>Standard Measurement Technique:</strong> Sit quietly for 5 minutes before reading. Keep back supported, feet flat on the floor, and arm supported at heart level with an appropriately sized cuff.
                </span>
              </div>
            </div>
          )}

          {isGlucose && (
            <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 rounded-2xl p-6 sm:p-7 space-y-4 shadow-sm">
              <div className="flex items-center gap-2">
                <Droplets className="w-5 h-5 text-amber-500" />
                <h4 className="text-base font-bold text-[#1D1D1F] dark:text-white">
                  American Diabetes Association (ADA) Glycemic Target Guidelines
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#F6F5F4] dark:bg-[#0F2420] border border-[#E1DCD3] dark:border-white/10 space-y-1">
                  <p className="font-bold text-[#1D1D1F] dark:text-white">Fasting Blood Glucose</p>
                  <p className="text-[#64666A] dark:text-[#868685] text-[11px]">
                    • Normal: 70–99 mg/dL<br />
                    • Pre-diabetes: 100–125 mg/dL<br />
                    • Diabetes threshold: ≥126 mg/dL
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F6F5F4] dark:bg-[#0F2420] border border-[#E1DCD3] dark:border-white/10 space-y-1">
                  <p className="font-bold text-[#1D1D1F] dark:text-white">Post-Meal (2 Hours)</p>
                  <p className="text-[#64666A] dark:text-[#868685] text-[11px]">
                    • Normal: &lt;140 mg/dL<br />
                    • Pre-diabetes: 140–199 mg/dL<br />
                    • Diabetes threshold: ≥200 mg/dL
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-300/40 space-y-1">
                  <p className="font-bold text-amber-900 dark:text-amber-200">Rule of 15 (Hypoglycemia)</p>
                  <p className="text-amber-800 dark:text-amber-300 text-[11px]">
                    If glucose &lt;70 mg/dL: consume 15g fast-acting sugar (fruit juice or glucose tabs). Re-test in 15 minutes.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Historical Measurements Table */}
          <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 rounded-2xl p-6 sm:p-7 space-y-4 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E1DCD3] dark:border-white/10 pb-3">
              <h3 className="text-base sm:text-lg font-bold text-[#1D1D1F] dark:text-white">
                Documented Historical Measurements ({trendSummary.history.length})
              </h3>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F6F5F4] dark:bg-[#0F2420] text-[#64666A] dark:text-[#868685] font-semibold border-b border-[#E1DCD3] dark:border-white/10">
                  <tr>
                    <th className="p-3">Measurement Date</th>
                    <th className="p-3">Value</th>
                    <th className="p-3">Unit</th>
                    <th className="p-3">Reference Range</th>
                    <th className="p-3">Source Page</th>
                    <th className="p-3">Traceability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1DCD3] dark:divide-white/10">
                  {trendSummary.history.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F6F5F4]/60 dark:hover:bg-[#0F2420]/60 transition">
                      <td className="p-3 font-medium text-[#1D1D1F] dark:text-white">
                        {item.displayDate}
                      </td>
                      <td className="p-3 font-bold text-[#1D1D1F] dark:text-white">
                        {item.value}
                      </td>
                      <td className="p-3 text-[#64666A] dark:text-[#868685] font-medium">
                        {item.unit || 'N/A'}
                      </td>
                      <td className="p-3 text-[#64666A] dark:text-[#868685]">
                        {item.referenceRange || 'N/A'}
                      </td>
                      <td className="p-3">
                        <span className="inline-flex items-center space-x-1 bg-[#E3FAF2] dark:bg-[#123F3A] text-[#006241] dark:text-[#9FE870] font-semibold px-2 py-0.5 rounded-md text-[11px]">
                          <FileText className="w-3 h-3 text-[#006241]" />
                          <span>Page {item.sourcePageNumber || 1}</span>
                        </span>
                      </td>
                      <td className="p-3">
                        {item.sourceReportId ? (
                          <Link
                            href={`/dashboard/documents?id=${item.sourceReportId}`}
                            className="inline-flex items-center space-x-1 text-[#006241] font-bold hover:underline"
                          >
                            <span>View Source</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-[#64666A] italic">Logged</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
      </main>

      <LogVitalModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        members={members}
        defaultMemberId={selectedMemberId}
        onVitalLogged={() => reloadMetrics(selectedMemberId)}
      />
    </div>
  )
}
