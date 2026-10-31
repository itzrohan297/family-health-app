'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Clock,
  FileText,
  Activity,
  Pill,
  ShieldAlert,
  AlertTriangle,
  User,
  ExternalLink,
  Sparkles,
  Search,
  ArrowUpDown,
  X,
  Stethoscope,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { DashboardHeader } from '@/components/DashboardHeader'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { FamilyMember } from '@/lib/mock-data'
import {
  TimelineEvent,
  fetchMemberTimeline,
} from '@/lib/services/timeline'

const EVENT_TYPE_BADGES: Record<string, { label: string; bg: string; text: string; icon: React.ReactNode }> = {
  DOCUMENT: {
    label: 'Report / Document',
    bg: 'bg-[#DDF2E8] dark:bg-[#193833]',
    text: 'text-[#237C70] dark:text-[#38A394]',
    icon: <FileText className="w-3.5 h-3.5" />,
  },
  TEST_RESULT: {
    label: 'Lab & Diagnostic Test',
    bg: 'bg-blue-50 dark:bg-blue-950/80',
    text: 'text-blue-700 dark:text-blue-300',
    icon: <Activity className="w-3.5 h-3.5" />,
  },
  FINDING: {
    label: 'Clinical Finding',
    bg: 'bg-indigo-50 dark:bg-indigo-950/80',
    text: 'text-indigo-700 dark:text-indigo-300',
    icon: <Stethoscope className="w-3.5 h-3.5" />,
  },
  MEDICINE_STARTED: {
    label: 'Detected Prescription',
    bg: 'bg-amber-50 dark:bg-amber-950/80',
    text: 'text-amber-800 dark:text-amber-300',
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
  },
  MEDICINE_CONFIRMED: {
    label: 'Active Medicine',
    bg: 'bg-[#DDF2E8] dark:bg-[#193833]',
    text: 'text-[#237C70] dark:text-[#38A394]',
    icon: <Pill className="w-3.5 h-3.5" />,
  },
  MEDICINE_COMPLETED: {
    label: 'Completed Course',
    bg: 'bg-purple-50 dark:bg-purple-950/80',
    text: 'text-purple-700 dark:text-purple-300',
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  MEDICINE_STOPPED: {
    label: 'Stopped Medicine',
    bg: 'bg-[#EEF4EF] dark:bg-[#1A3833]',
    text: 'text-[#697873] dark:text-[#8FA69F]',
    icon: <X className="w-3.5 h-3.5" />,
  },
  INTERACTION_CHECK: {
    label: 'Safety Check',
    bg: 'bg-amber-100 dark:bg-amber-950/90',
    text: 'text-amber-900 dark:text-amber-200',
    icon: <ShieldAlert className="w-3.5 h-3.5" />,
  },
}

export default function FamilyTimelinePage() {
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<string>('')

  const [events, setEvents] = useState<TimelineEvent[]>([])
  const [filterType, setFilterType] = useState<string>('ALL')
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const [selectedEventDetail, setSelectedEventDetail] = useState<TimelineEvent | null>(null)

  // Load user & family members
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserEmail(user.email || null)
    })
    async function loadMembers() {
      try {
        const data = await fetchFamilyMembers()
        setMembers(data)
        if (data.length > 0) {
          setSelectedMemberId(data[0].id)
        }
      } catch (err) {
        console.error('Error loading family members:', err)
      }
    }
    loadMembers()
  }, [])

  useEffect(() => {
    let isMounted = true
    if (selectedMemberId) {
      fetchMemberTimeline(selectedMemberId, filterType, sortOrder).then((data) => {
        if (isMounted) {
          let eventList = data
          if (eventList.length === 0 && process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
            eventList = [
              {
                id: 'evt-1',
                memberId: selectedMemberId,
                eventType: 'DOCUMENT',
                title: 'Comprehensive Metabolic Panel (CMP)',
                description: 'Blood chemistry report processed via AyurVault OCR engine. Fasting glucose and liver function tests within reference intervals.',
                eventDate: new Date().toISOString(),
                displayDate: 'Today',
                sourceReportId: null,
                sourcePageNumber: 1,
                sourceText: null,
                confidence: 0.98,
                uncertain: false,
                aiExplanation: 'Routine blood chemistry within standard reference intervals.',
                metadata: { doctor: 'Dr. Anita Desai', clinic: 'Max Super Speciality Hospital' },
                createdAt: new Date().toISOString(),
              },
              {
                id: 'evt-2',
                memberId: selectedMemberId,
                eventType: 'MEDICINE_STARTED',
                title: 'Prescribed Metformin 500mg',
                description: 'Started regular dosage: 1 tablet twice daily with meals.',
                eventDate: new Date(Date.now() - 86400000 * 3).toISOString(),
                displayDate: '3 days ago',
                sourceReportId: null,
                sourcePageNumber: null,
                sourceText: null,
                confidence: 1.0,
                uncertain: false,
                aiExplanation: null,
                metadata: { doctor: 'Dr. Anita Desai' },
                createdAt: new Date().toISOString(),
              },
              {
                id: 'evt-3',
                memberId: selectedMemberId,
                eventType: 'FINDING',
                title: 'Blood Pressure Logged: 120/80 mmHg',
                description: 'Resting morning measurement recorded. Optimal AHA category.',
                eventDate: new Date(Date.now() - 86400000 * 7).toISOString(),
                displayDate: '1 week ago',
                sourceReportId: null,
                sourcePageNumber: null,
                sourceText: null,
                confidence: 1.0,
                uncertain: false,
                aiExplanation: null,
                metadata: { device: 'Omron HEM-7120' },
                createdAt: new Date().toISOString(),
              },
            ]
          }
          setEvents(eventList)
          setIsLoading(false)
        }
      })
    }
    return () => {
      isMounted = false
    }
  }, [selectedMemberId, filterType, sortOrder])

  // Search filter
  const filteredEvents = events.filter((e) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      e.title.toLowerCase().includes(q) ||
      e.description.toLowerCase().includes(q) ||
      (e.sourceText && e.sourceText.toLowerCase().includes(q))
    )
  })

  const selectedMemberName = members.find((m) => m.id === selectedMemberId)?.name || 'Family Member'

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
              <Clock className="h-3.5 w-3.5" />
              Health Timeline
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[#64666A] dark:text-[#868685] text-[11px] font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-[#006241] dark:text-[#9FE870]" />
            <span>Chronological Traceability Active</span>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Banner Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-6 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-[#E3FAF2] dark:bg-[#123F3A] rounded-2xl text-[#006241] dark:text-[#9FE870]">
                <Clock className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1D1D1F] dark:text-white tracking-tight">
                Family Health Timeline
              </h1>
            </div>
            <p className="text-xs text-[#64666A] dark:text-[#868685] max-w-2xl pl-11">
              Chronological, source-traceable history combining documents, lab tests, prescriptions, and safety events.
            </p>
          </div>

          {/* Member Selector & Sort Toggle */}
          <div className="flex flex-wrap items-center gap-3">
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

            <button
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="flex items-center space-x-1.5 px-4 py-2 bg-[#F6F5F4] hover:bg-[#E3FAF2] dark:bg-[#0F2420] dark:hover:bg-[#123F3A] text-[#1D1D1F] dark:text-white font-semibold text-xs rounded-full transition-all active:scale-95 border border-[#E1DCD3] dark:border-white/10 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#006241]" />
              <span>{sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Search Box */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64666A]" />
              <input
                type="text"
                placeholder="Search medical events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-[#F6F5F4] dark:bg-[#0F2420] rounded-full border border-[#E1DCD3] dark:border-white/10 text-xs text-[#1D1D1F] dark:text-white focus:ring-2 focus:ring-[#006241] outline-none placeholder-[#64666A]"
              />
            </div>

            {/* Event Type Filter Pills */}
            <div className="flex items-center space-x-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 no-scrollbar">
              {[
                { id: 'ALL', label: 'All Events' },
                { id: 'DOCUMENT', label: 'Reports' },
                { id: 'TEST_RESULT', label: 'Lab Tests' },
                { id: 'MEDICINE_CONFIRMED', label: 'Medicines' },
                { id: 'INTERACTION_CHECK', label: 'Safety Checks' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilterType(f.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                    filterType === f.id
                      ? 'bg-[#006241] text-white shadow-sm'
                      : 'bg-[#F6F5F4] dark:bg-[#0F2420] text-[#64666A] dark:text-[#868685] hover:bg-[#E3FAF2]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

      {/* Timeline Stream */}
      {isLoading ? (
        <div className="py-16 text-center text-[#64666A] dark:text-[#868685] animate-pulse text-xs">
          Loading health timeline events for {selectedMemberName}...
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 rounded-2xl p-12 text-center space-y-3 shadow-sm">
          <Clock className="w-10 h-10 text-[#64666A] dark:text-[#868685] mx-auto opacity-60" />
          <h3 className="text-lg font-bold text-[#1D1D1F] dark:text-white">
            No Timeline Events Found
          </h3>
          <p className="text-sm text-[#64666A] dark:text-[#868685] max-w-md mx-auto">
            Upload medical reports or confirm prescriptions to populate {selectedMemberName}&apos;s chronological health timeline.
          </p>
        </div>
      ) : (
        <div className="relative border-l-2 border-[#E1DCD3] dark:border-white/10 ml-4 sm:ml-8 space-y-6 py-4">
          {filteredEvents.map((evt) => {
            const badge = EVENT_TYPE_BADGES[evt.eventType] || EVENT_TYPE_BADGES['DOCUMENT']
            return (
              <div key={evt.id} className="relative group pl-6 sm:pl-8">
                {/* Timeline node icon dot */}
                <div className="absolute -left-[17px] top-1.5 w-8 h-8 rounded-full border-2 border-[#006241] bg-white dark:bg-[#16332E] flex items-center justify-center text-[#006241] dark:text-[#9FE870] shadow-sm">
                  {badge.icon}
                </div>

                {/* Event Card */}
                <div
                  onClick={() => setSelectedEventDetail(evt)}
                  className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm hover:border-[#006241]/40 transition cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${badge.bg} ${badge.text}`}>
                        {badge.label}
                      </span>
                      <span className="text-xs font-semibold text-[#64666A] dark:text-[#868685]">
                        {evt.displayDate}
                      </span>
                    </div>

                    {evt.sourceReportId && (
                      <span className="inline-flex items-center space-x-1 text-xs font-semibold text-[#006241] dark:text-[#9FE870] bg-[#E3FAF2] dark:bg-[#123F3A] px-2.5 py-0.5 rounded-xl">
                        <FileText className="w-3 h-3" />
                        <span>Source Page {evt.sourcePageNumber || 1}</span>
                      </span>
                    )}
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#1D1D1F] dark:text-white">
                      {evt.title}
                    </h3>
                    <p className="text-xs text-[#64666A] dark:text-[#868685] leading-relaxed">
                      {evt.description}
                    </p>
                  </div>

                  {/* Source snippet preview if available */}
                  {evt.sourceText && (
                    <div className="bg-[#EEF4EF] dark:bg-[#193833]/60 p-2.5 rounded-2xl border border-[#E3EAE5] dark:border-white/10 text-xs font-mono text-[#263633] dark:text-[#EEF4EF] truncate">
                      Snippet: &ldquo;{evt.sourceText}&rdquo;
                    </div>
                  )}

                  {/* Separate AI Explanation tag preview */}
                  {evt.aiExplanation && (
                    <div className="bg-[#DDF2E8]/40 dark:bg-[#193833]/40 border border-[#237C70]/20 p-2.5 rounded-2xl text-xs space-y-1">
                      <div className="flex items-center space-x-1 text-[#237C70] dark:text-[#38A394] font-bold">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Educational Explanation:</span>
                      </div>
                      <p className="text-[#263633] dark:text-[#EEF4EF] line-clamp-2">
                        {evt.aiExplanation}
                      </p>
                    </div>
                  )}

                  {/* Footer link trigger */}
                  <div className="pt-2 border-t border-[#E3EAE5] dark:border-white/10 flex items-center justify-between text-xs text-[#237C70] dark:text-[#38A394] hover:underline font-semibold">
                    <span>View Event Details →</span>
                    {evt.sourceReportId && (
                      <Link
                        href={`/dashboard/documents?id=${evt.sourceReportId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center space-x-1 text-[#237C70] dark:text-[#38A394] hover:underline"
                      >
                        <span>Open Document</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* EVENT DETAIL MODAL */}
      {selectedEventDetail && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 rounded-2xl max-w-lg w-full p-6 sm:p-7 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E1DCD3] dark:border-white/10 pb-3">
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-[#006241]" />
                <h3 className="text-lg font-bold text-[#1D1D1F] dark:text-white">Timeline Event Details</h3>
              </div>
              <button
                onClick={() => setSelectedEventDetail(null)}
                className="text-[#64666A] hover:text-[#1D1D1F] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#64666A] dark:text-[#868685]">
                  {selectedEventDetail.eventType.replace('_', ' ')}
                </span>
                <span className="text-xs font-semibold text-[#64666A] dark:text-[#868685]">
                  {selectedEventDetail.displayDate}
                </span>
              </div>

              <div>
                <h4 className="text-lg font-bold text-[#1D1D1F] dark:text-white">
                  {selectedEventDetail.title}
                </h4>
                <p className="text-xs text-[#64666A] dark:text-[#868685] mt-1">
                  {selectedEventDetail.description}
                </p>
              </div>

              {/* 1. EXTRACTED FROM DOCUMENT SECTION */}
              <div className="bg-[#F6F5F4] dark:bg-[#0F2420] p-4 rounded-2xl space-y-2 border border-[#E1DCD3] dark:border-white/10">
                <div className="flex items-center justify-between text-xs font-bold text-[#1D1D1F] dark:text-white border-b border-[#E1DCD3] dark:border-white/10 pb-1.5">
                  <span>1. Extracted Document Information</span>
                  {selectedEventDetail.sourcePageNumber && (
                    <span className="text-[#006241]">Page {selectedEventDetail.sourcePageNumber}</span>
                  )}
                </div>

                {selectedEventDetail.sourceText && (
                  <div className="text-xs font-mono text-[#1D1D1F] dark:text-white pt-1">
                    Raw Snippet: &ldquo;{selectedEventDetail.sourceText}&rdquo;
                  </div>
                )}

                {selectedEventDetail.confidence && (
                  <div className="text-[11px] text-[#64666A] dark:text-[#868685] pt-1">
                    Extraction Confidence: {Math.round(selectedEventDetail.confidence * 100)}%
                  </div>
                )}
              </div>

              {/* 2. SEPARATE AI EXPLANATION SECTION */}
              {selectedEventDetail.aiExplanation && (
                <div className="bg-[#E3FAF2]/60 dark:bg-[#123F3A]/40 border border-[#006241]/20 p-4 rounded-2xl space-y-2 text-xs">
                  <div className="flex items-center space-x-1.5 text-[#006241] dark:text-[#9FE870] font-bold border-b border-[#006241]/20 pb-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>2. AI Educational Explanation</span>
                  </div>
                  <p className="text-[#1D1D1F] dark:text-white leading-relaxed">
                    {selectedEventDetail.aiExplanation}
                  </p>
                  <div className="text-[10px] text-[#006241] dark:text-[#9FE870] italic pt-1">
                    Informational only. Not a medical diagnosis.
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#E1DCD3] dark:border-white/10 flex justify-between items-center">
              {selectedEventDetail.sourceReportId ? (
                <Link
                  href={`/dashboard/documents?id=${selectedEventDetail.sourceReportId}`}
                  className="inline-flex items-center space-x-1 text-xs font-bold text-[#006241] hover:underline"
                >
                  <span>Open Source Document →</span>
                </Link>
              ) : (
                <span className="text-xs text-[#64666A]">System Logged</span>
              )}

              <button
                onClick={() => setSelectedEventDetail(null)}
                className="px-4 py-2 bg-[#006241] hover:bg-[#123F3A] active:scale-95 text-white font-semibold text-xs rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      </main>
    </div>
  )
}
