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
          setTrendSummary(summary)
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

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      <DashboardHeader userEmail={userEmail} />

      {/* Sub Header Navigation Bar */}
      <div className="border-b border-[#E3EAE5] dark:border-white/10 bg-white/70 dark:bg-[#122825]/70 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8 text-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-semibold text-[#697873] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Family Sanctuary</span>
            </Link>
            <span className="text-[#E3EAE5] dark:text-white/20">•</span>
            <span className="font-bold text-[#237C70] dark:text-[#38A394] flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5" />
              Health Metrics &amp; Trends
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[#697873] dark:text-[#8FA69F] text-[11px] font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-[#237C70] dark:text-[#38A394]" />
            <span>Traceable Extraction Vault</span>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Banner Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-[#DDF2E8] dark:bg-[#193833] rounded-2xl text-[#237C70] dark:text-[#38A394]">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#123F3A] dark:text-[#EEF4EF] tracking-tight">
                Health Metrics &amp; Trend Analysis
              </h1>
            </div>
            <p className="text-xs text-[#697873] dark:text-[#8FA69F] max-w-2xl pl-11">
              Historical medical measurement trends, exact units, reference ranges, and source document traceability.
            </p>
          </div>

          {/* Member & Metric Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Member Dropdown */}
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#697873]" />
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="pl-9 pr-8 py-2 bg-[#EEF4EF] dark:bg-[#1A3833] text-[#123F3A] dark:text-[#EEF4EF] text-xs font-semibold rounded-2xl border border-[#E3EAE5] dark:border-white/10 focus:ring-2 focus:ring-[#237C70] outline-none cursor-pointer"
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
                <BarChart3 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#237C70]" />
                <select
                  value={selectedMetricName}
                  onChange={(e) => setSelectedMetricName(e.target.value)}
                  className="pl-9 pr-8 py-2 bg-[#DDF2E8] dark:bg-[#193833] text-[#123F3A] dark:text-[#DDF2E8] text-xs font-bold rounded-2xl border border-[#237C70]/30 focus:ring-2 focus:ring-[#237C70] outline-none cursor-pointer"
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-2xl bg-[#237C70] hover:bg-[#1b6258] text-white shadow-sm transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Vital</span>
            </button>
          </div>
        </div>

        {/* Safety Notice */}
        <div className="bg-[#DDF2E8]/60 dark:bg-[#193833]/40 border border-[#237C70]/20 rounded-2xl p-4 flex items-start space-x-3">
          <ShieldCheck className="w-5 h-5 text-[#237C70] dark:text-[#38A394] shrink-0 mt-0.5" />
          <div className="text-xs text-[#123F3A] dark:text-[#DDF2E8]">
            <strong className="font-semibold">Neutral Data Presentation:</strong> Trend directions (Increased, Decreased, Unchanged) represent raw mathematical comparisons. They do not constitute a medical judgment or diagnosis.
          </div>
        </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-500 dark:text-slate-400 animate-pulse">
          Loading health metrics &amp; historical trend charts for {selectedMemberName}...
        </div>
      ) : availableMetrics.length === 0 ? (
        <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-3xl p-12 text-center space-y-3 shadow-sm">
          <Activity className="w-10 h-10 text-[#697873] dark:text-[#8FA69F] mx-auto opacity-60" />
          <h3 className="text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF]">
            No Extracted Health Metrics Available
          </h3>
          <p className="text-sm text-[#697873] dark:text-[#8FA69F] max-w-md mx-auto">
            Upload medical report PDFs or images to extract lab test results, blood pressure, and diagnostic metrics automatically.
          </p>
        </div>
      ) : trendSummary ? (
        <div className="space-y-6">
          {/* Stat Cards Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Latest Value */}
            <div className="bg-white dark:bg-[#122825] p-5 rounded-3xl border border-[#E3EAE5] dark:border-white/10 shadow-sm space-y-2 card-hover-lift">
              <span className="text-[11px] font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider block">
                Latest Measurement
              </span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-[#123F3A] dark:text-[#EEF4EF]">
                  {trendSummary.latestValue !== null ? String(trendSummary.latestValue) : 'N/A'}
                </span>
                <span className="text-xs font-semibold text-[#697873] dark:text-[#8FA69F]">
                  {trendSummary.unit}
                </span>
              </div>
              {trendSummary.referenceRange && (
                <div className="text-xs text-[#697873] dark:text-[#8FA69F] pt-1">
                  Documented Ref: {trendSummary.referenceRange}
                </div>
              )}
            </div>

            {/* Card 2: Previous Value */}
            <div className="bg-white dark:bg-[#122825] p-5 rounded-3xl border border-[#E3EAE5] dark:border-white/10 shadow-sm space-y-2 card-hover-lift">
              <span className="text-[11px] font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider block">
                Previous Measurement
              </span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-[#123F3A] dark:text-[#EEF4EF]">
                  {trendSummary.previousValue !== null ? String(trendSummary.previousValue) : 'None'}
                </span>
                <span className="text-xs font-semibold text-[#697873] dark:text-[#8FA69F]">
                  {trendSummary.unit}
                </span>
              </div>
              <div className="text-xs text-[#697873] dark:text-[#8FA69F] pt-1">
                {trendSummary.history.length > 1 ? `Based on ${trendSummary.history.length} data points` : 'First recorded entry'}
              </div>
            </div>

            {/* Card 3: Absolute & Pct Change */}
            <div className="bg-white dark:bg-[#122825] p-5 rounded-3xl border border-[#E3EAE5] dark:border-white/10 shadow-sm space-y-2 card-hover-lift">
              <span className="text-[11px] font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider block">
                Documented Change
              </span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-black text-[#123F3A] dark:text-[#EEF4EF]">
                  {trendSummary.absoluteChange !== null
                    ? `${trendSummary.absoluteChange > 0 ? '+' : ''}${trendSummary.absoluteChange}`
                    : 'N/A'}
                </span>
                <span className="text-xs font-semibold text-[#697873] dark:text-[#8FA69F]">
                  {trendSummary.unit}
                </span>
              </div>
              {trendSummary.percentageChange !== null && (
                <div className="text-xs font-semibold text-[#237C70] dark:text-[#38A394] pt-1">
                  {trendSummary.percentageChange > 0 ? '+' : ''}{trendSummary.percentageChange}% change
                </div>
              )}
            </div>

            {/* Card 4: Direction */}
            <div className="bg-white dark:bg-[#122825] p-5 rounded-3xl border border-[#E3EAE5] dark:border-white/10 shadow-sm space-y-2 card-hover-lift">
              <span className="text-[11px] font-bold text-[#697873] dark:text-[#8FA69F] uppercase tracking-wider block">
                Mathematical Trend
              </span>
              <div className="pt-1">
                {trendSummary.direction === 'INCREASED' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-xs rounded-xl border border-amber-200/50">
                    <ArrowUpRight className="w-4 h-4 text-amber-600" />
                    <span>Increased</span>
                  </span>
                )}
                {trendSummary.direction === 'DECREASED' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] font-bold text-xs rounded-xl border border-[#237C70]/20">
                    <ArrowDownRight className="w-4 h-4 text-[#237C70]" />
                    <span>Decreased</span>
                  </span>
                )}
                {trendSummary.direction === 'UNCHANGED' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-[#EEF4EF] dark:bg-[#1A3833] text-[#263633] dark:text-[#EEF4EF] font-bold text-xs rounded-xl">
                    <Minus className="w-4 h-4 text-[#697873]" />
                    <span>Unchanged</span>
                  </span>
                )}
                {trendSummary.direction === 'COMPOSITE_VALUE' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-bold text-xs rounded-xl">
                    <Activity className="w-4 h-4 text-teal-600" />
                    <span>Composite Value</span>
                  </span>
                )}
                {trendSummary.direction === 'NO_PREVIOUS_VALUE_AVAILABLE' && (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-[#EEF4EF] dark:bg-[#1A3833] text-[#697873] dark:text-[#8FA69F] font-bold text-xs rounded-xl">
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
          <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                  {trendSummary.metricName} Trend Chart ({trendSummary.unit})
                </h3>
                <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                  Real extracted values plotted chronologically across medical document dates.
                </p>
              </div>
            </div>

            {trendSummary.chartSeries.length === 0 ? (
              <div className="py-12 text-center text-[#697873] dark:text-[#8FA69F] text-xs">
                No numeric trend data points available for charting.
              </div>
            ) : (
              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendSummary.chartSeries}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} stroke="#697873" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#697873' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#697873' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#123F3A',
                        borderColor: '#237C70',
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
                          stroke="#237C70"
                          strokeWidth={3}
                          dot={{ r: 5 }}
                        />
                      </>
                    ) : (
                      <Line
                        type="monotone"
                        dataKey="value"
                        name={`${trendSummary.metricName} (${trendSummary.unit})`}
                        stroke="#237C70"
                        strokeWidth={3}
                        dot={{ r: 6, fill: '#237C70' }}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Historical Measurements Table */}
          <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3">
              <h3 className="text-base sm:text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                Documented Historical Measurements ({trendSummary.history.length})
              </h3>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EEF4EF] dark:bg-[#193833] text-[#697873] dark:text-[#8FA69F] font-semibold border-b border-[#E3EAE5] dark:border-white/10">
                  <tr>
                    <th className="p-3">Measurement Date</th>
                    <th className="p-3">Value</th>
                    <th className="p-3">Unit</th>
                    <th className="p-3">Reference Range</th>
                    <th className="p-3">Source Page</th>
                    <th className="p-3">Traceability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3EAE5] dark:divide-white/10">
                  {trendSummary.history.map((item) => (
                    <tr key={item.id} className="hover:bg-[#EEF4EF]/50 dark:hover:bg-[#193833]/50 transition">
                      <td className="p-3 font-medium text-[#263633] dark:text-[#EEF4EF]">
                        {item.displayDate}
                      </td>
                      <td className="p-3 font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                        {item.value}
                      </td>
                      <td className="p-3 text-[#697873] dark:text-[#8FA69F] font-medium">
                        {item.unit || 'N/A'}
                      </td>
                      <td className="p-3 text-[#697873] dark:text-[#8FA69F]">
                        {item.referenceRange || 'N/A'}
                      </td>
                      <td className="p-3">
                        <span className="inline-flex items-center space-x-1 bg-[#EEF4EF] dark:bg-[#193833] text-[#123F3A] dark:text-[#EEF4EF] font-semibold px-2 py-0.5 rounded-md text-[11px]">
                          <FileText className="w-3 h-3 text-[#237C70]" />
                          <span>Page {item.sourcePageNumber || 1}</span>
                        </span>
                      </td>
                      <td className="p-3">
                        {item.sourceReportId ? (
                          <Link
                            href={`/dashboard/documents?id=${item.sourceReportId}`}
                            className="inline-flex items-center space-x-1 text-[#237C70] font-bold hover:underline"
                          >
                            <span>View Source</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-[#697873] italic">Logged</span>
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
