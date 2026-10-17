'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Download,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Activity,
  AlertTriangle,
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { TraceableDocumentViewer } from '@/components/TraceableDocumentViewer'
import { supabase } from '@/lib/supabase'
import {
  fetchHealthReportById,
  getSignedReportUrl,
  mapDbReportToExtractedRecord,
} from '@/lib/services/reports'
import { ExtractedMedicalRecord } from '@/lib/types/medical'

interface ReportDetailPageProps {
  params: Promise<{ id: string }>
}

export default function ReportDetailPage({ params }: ReportDetailPageProps) {
  const router = useRouter()
  const resolvedParams = use(params)
  const reportId = resolvedParams.id

  const [record, setRecord] = useState<ExtractedMedicalRecord | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    async function loadReport() {
      try {
        setIsLoading(true)
        setErrorMsg(null)

        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          setUserEmail(user.email || null)
        }

        const details = await fetchHealthReportById(reportId)
        if (!details) {
          setErrorMsg('Medical document record not found or access restricted.')
          return
        }

        const signedUrl = await getSignedReportUrl(details.dbReport.file_url || '')
        const mapped = mapDbReportToExtractedRecord(
          details.dbReport,
          details.memberName,
          signedUrl || undefined
        )
        setRecord(mapped)
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to load report'
        console.error('Error loading report detail:', err)
        setErrorMsg(msg)
      } finally {
        setIsLoading(false)
      }
    }

    if (reportId) {
      loadReport()
    }
  }, [reportId])

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      <DashboardHeader userEmail={userEmail} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#697873] dark:text-[#8FA69F]">
            <Link href="/dashboard" className="hover:text-[#237C70] transition-colors flex items-center gap-1">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Overview</span>
            </Link>
            <span>/</span>
            <Link href="/dashboard/documents" className="hover:text-[#237C70] transition-colors">
              Medical Reports
            </Link>
            <span>/</span>
            <span className="font-semibold text-[#123F3A] dark:text-[#EEF4EF] truncate max-w-[200px]">
              {record?.fileName || reportId}
            </span>
          </div>

          <Link
            href="/dashboard/documents"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-3 py-1.5 text-xs font-semibold text-[#697873] hover:text-[#123F3A] transition-colors shadow-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Vault</span>
          </Link>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-16 text-center shadow-sm">
            <Loader2 className="h-8 w-8 text-[#237C70] animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#123F3A] dark:text-[#EEF4EF]">
              Loading clinical report and verifying RLS authorization...
            </p>
          </div>
        )}

        {/* Error State */}
        {errorMsg && (
          <div className="rounded-3xl border border-rose-200 dark:border-rose-900 bg-rose-50/80 dark:bg-rose-950/40 p-8 text-center space-y-3">
            <AlertCircle className="h-8 w-8 text-rose-600 mx-auto" />
            <h3 className="text-base font-bold text-rose-900 dark:text-rose-200">{errorMsg}</h3>
            <p className="text-xs text-rose-700 dark:text-rose-400">
              Please ensure this report belongs to an authorized family member in your private health vault.
            </p>
            <Link
              href="/dashboard/documents"
              className="inline-block rounded-xl bg-[#123F3A] text-white px-4 py-2 text-xs font-bold shadow-md hover:bg-[#237C70] transition-colors mt-2"
            >
              Return to Medical Reports
            </Link>
          </div>
        )}

        {/* Real Document Content & Clinical Entity Breakdown */}
        {record && !isLoading && (
          <div className="space-y-6">
            {/* Header Information Banner */}
            <div className="rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#DDF2E8] dark:bg-[#193833] px-2.5 py-0.5 text-[11px] font-bold text-[#123F3A] dark:text-[#DDF2E8]">
                  <ShieldCheck className="h-3 w-3 text-[#237C70]" />
                  <span>Clinical Document • {record.documentType}</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                  {record.fileName}
                </h1>
                <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                  Profile: <span className="font-semibold text-[#123F3A] dark:text-[#EEF4EF]">{record.patientInfo?.patientName || 'Family Member'}</span> • Uploaded: {new Date(record.uploadedAt).toLocaleDateString()}
                </p>
              </div>

              {record.fileUrl && (
                <a
                  href={record.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#123F3A] to-[#237C70] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#123F3A]/20 hover:scale-[1.02] transition-transform shrink-0"
                >
                  <Download className="h-4 w-4 text-[#DDF2E8]" />
                  <span>Download Original Document</span>
                </a>
              )}
            </div>

            {/* Embedded Traceable Document Viewer */}
            <div className="rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-2 sm:p-4 shadow-sm">
              <TraceableDocumentViewer
                record={record}
                onClose={() => router.push('/dashboard/documents')}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
