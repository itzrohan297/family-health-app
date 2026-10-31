'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  FileText,
  Search,
  RefreshCw,
  AlertCircle,
  FolderOpen,
  ArrowLeft,
  ShieldCheck,
  FileQuestion,
} from 'lucide-react'

import { supabase } from '@/lib/supabase'
import { FamilyMember, MedicalReport } from '@/lib/mock-data'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import {
  fetchHealthReports,
  fetchHealthReportById,
  mapDbReportToExtractedRecord,
  getSignedReportUrl,
  deleteHealthReport,
} from '@/lib/services/reports'
import { ExtractedMedicalRecord } from '@/lib/types/medical'
import { useTranslation } from '@/lib/i18n'

import { DashboardHeader } from '@/components/DashboardHeader'
import { ReportCard } from '@/components/ReportCard'
import { UploadButton } from '@/components/UploadButton'
import { TraceableDocumentViewer } from '@/components/TraceableDocumentViewer'

export default function DocumentsPage() {
  const { t } = useTranslation()

  // State
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [reports, setReports] = useState<MedicalReport[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Filters
  const [selectedMemberFilter, setSelectedMemberFilter] = useState<string>('All')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Viewer state
  const [selectedExtractedRecord, setSelectedExtractedRecord] = useState<ExtractedMedicalRecord | null>(null)

  const loadData = async () => {
    try {
      setIsLoading(true)
      setErrorMsg(null)

      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserEmail(user.email || null)
        const [realMembers, realReports] = await Promise.all([
          fetchFamilyMembers(),
          fetchHealthReports(),
        ])
        setFamilyMembers(realMembers)
        setReports(realReports)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load documents from database'
      console.error('Error fetching documents:', err)
      setErrorMsg(msg)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let ignore = false
    async function init() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (ignore) return
        if (user) {
          setUserEmail(user.email || null)
          const [realMembers, realReports] = await Promise.all([
            fetchFamilyMembers(),
            fetchHealthReports(),
          ])
          if (!ignore) {
            setFamilyMembers(realMembers)
            setReports(realReports)
          }
        } else if (process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
          const { INITIAL_FAMILY_MEMBERS: mockMems, INITIAL_REPORTS: mockReps } = await import('@/lib/mock-data')
          if (!ignore) {
            setUserEmail('rajesh.sharma@healthvault.org')
            setFamilyMembers(mockMems)
            setReports(mockReps)
          }
        }
      } catch (err: unknown) {
        if (!ignore) {
          const msg = err instanceof Error ? err.message : 'Failed to load documents'
          console.error('Error fetching documents:', err)
          setErrorMsg(msg)
        }
      } finally {
        if (!ignore) {
          setIsLoading(false)
        }
      }
    }

    init()
    return () => {
      ignore = true
    }
  }, [])

  const handleReportUploaded = (newReport: MedicalReport) => {
    setReports((prev) => [newReport, ...prev])
  }

  const handleViewReport = async (rep: MedicalReport) => {
    try {
      const details = await fetchHealthReportById(rep.id)
      if (details) {
        const signedUrl = await getSignedReportUrl(details.dbReport.file_url || '')
        const extracted = mapDbReportToExtractedRecord(
          details.dbReport,
          details.memberName,
          signedUrl || undefined
        )
        setSelectedExtractedRecord(extracted)
        return
      }
    } catch (err) {
      console.error('Error fetching report details:', err)
    }

    const fallbackRecord = mapDbReportToExtractedRecord(
      {
        id: rep.id,
        member_id: rep.memberId,
        report_type: rep.category,
        file_url: rep.fileUrl || null,
        file_name: rep.title,
        report_date: null,
        hospital_name: rep.hospitalName || null,
        doctor_name: rep.doctorName || null,
        raw_text: null,
        ai_summary: rep.aiSummary || null,
        created_at: new Date().toISOString(),
      },
      rep.memberName
    )
    setSelectedExtractedRecord(fallbackRecord)
  }

  const handleDeleteReport = async (report: MedicalReport) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${report.title}"? This will permanently remove the document file from your private vault.`
    )
    if (!confirmDelete) return

    try {
      await deleteHealthReport(report.id)
      setReports((prev) => prev.filter((r) => r.id !== report.id))
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete medical document'
      alert(msg)
    }
  }

  const categories = [
    'All',
    'Blood Test',
    'X-Ray / Imaging',
    'Prescription',
    'ECG / Cardiology',
    'Lab Result',
    'General',
  ]

  const filteredReports = reports.filter((rep) => {
    const matchesCategory = selectedCategory === 'All' || rep.category === selectedCategory
    const matchesMember = selectedMemberFilter === 'All' || rep.memberId === selectedMemberFilter
    const matchesSearch =
      searchQuery === '' ||
      rep.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rep.memberName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rep.category.toLowerCase().includes(searchQuery.toLowerCase())

    return matchesCategory && matchesMember && matchesSearch
  })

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
              <span>{t('banner.title', 'Family Sanctuary')}</span>
            </Link>
            <span className="text-[#E3EAE5] dark:text-white/20">•</span>
            <span className="font-bold text-[#237C70] dark:text-[#38A394] flex items-center gap-1.5">
              <FolderOpen className="h-3.5 w-3.5" />
              {t('banner.medicalReports', 'Medical Documents')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[#697873] dark:text-[#8FA69F] text-[11px] font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-[#237C70] dark:text-[#38A394]" />
            <span>Private Storage Vault Active</span>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-8 space-y-6">
        {/* Page Banner Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 shadow-card">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
                <FileText className="h-5 w-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#123F3A] dark:text-[#EEF4EF] tracking-tight">
                {t('banner.medicalReports', 'Medical Documents & Lab Reports')}
              </h1>
            </div>
            <p className="text-xs text-[#697873] dark:text-[#8FA69F] max-w-2xl pl-12">
              {t('reports.subtitle', 'Blood tests, imaging, prescriptions, and diagnostic records with OCR extractions.')}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <UploadButton
              members={familyMembers}
              onReportUploaded={handleReportUploaded}
              variant="primary"
            />
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-4 shadow-card items-center">
          {/* Search Input */}
          <div className="relative sm:col-span-5">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#64666A]" />
            <input
              type="text"
              placeholder={t('reports.searchPlaceholder', 'Search documents, tests, or doctors...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#122825] pl-10 pr-3.5 py-2 text-xs text-[#1D1D1F] dark:text-[#EEF4EF] placeholder:text-[#64666A] focus:border-[#006241] focus:ring-2 focus:ring-[#006241]/20 focus:outline-none transition-all"
            />
          </div>

          {/* Family Member Filter */}
          <div className="sm:col-span-4">
            <select
              value={selectedMemberFilter}
              onChange={(e) => setSelectedMemberFilter(e.target.value)}
              className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#122825] px-3.5 py-2 text-xs text-[#1D1D1F] dark:text-[#EEF4EF] focus:border-[#006241] focus:ring-2 focus:ring-[#006241]/20 focus:outline-none font-medium transition-all cursor-pointer"
            >
              <option value="All">{t('reports.allMembers', 'All Family Members')}</option>
              {familyMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.relationship})
                </option>
              ))}
            </select>
          </div>

          {/* Quick Refresh Button */}
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E1DCD3] dark:border-white/10 bg-[#EEF4EF] dark:bg-[#193833] px-4 py-2 text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#E3FAF2] transition-all active:scale-95"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#006241]" />
              <span>Refresh Vault</span>
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 ${
                selectedCategory === cat
                  ? 'bg-[#006241] text-white shadow-sm'
                  : 'bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 text-[#64666A] dark:text-[#8FA69F] hover:bg-[#EEF4EF] hover:text-[#1D1D1F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Loading / Error / Reports Grid */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-16 text-center shadow-card">
            <RefreshCw className="h-8 w-8 text-[#237C70] animate-spin mb-3" />
            <p className="text-xs font-medium text-[#697873] dark:text-[#8FA69F]">
              Loading verified medical reports from vault...
            </p>
          </div>
        ) : errorMsg ? (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-5 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between shadow-card">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="underline font-bold"
            >
              Retry
            </button>
          </div>
        ) : filteredReports.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredReports.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onView={(r) => handleViewReport(r)}
                onDelete={(r) => handleDeleteReport(r)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E3EAE5] dark:border-white/10 bg-white/50 dark:bg-[#122825]/50 p-16 text-center shadow-card">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF4EF] dark:bg-[#193833] text-[#697873] mb-3">
              <FileQuestion className="h-7 w-7 text-[#237C70]" />
            </div>
            <h3 className="text-base font-bold text-[#123F3A] dark:text-[#EEF4EF]">
              No Documents Matching Filter
            </h3>
            <p className="mt-1 text-xs text-[#697873] dark:text-[#8FA69F] max-w-sm">
              Try adjusting your search terms or category selection to locate the desired report.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSelectedCategory('All')
                setSelectedMemberFilter('All')
              }}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#237C70] hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}
      </main>

      {/* Traceable Document Viewer Modal */}
      {selectedExtractedRecord && (
        <TraceableDocumentViewer
          record={selectedExtractedRecord}
          onClose={() => setSelectedExtractedRecord(null)}
        />
      )}
    </div>
  )
}
