'use client'

import { MedicalReport } from '@/lib/mock-data'
import {
  FileText,
  Calendar,
  User,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Clock,
  Eye,
  Download,
  Building2,
  Stethoscope,
  Trash2,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { getSignedReportUrl } from '@/lib/services/reports'

interface AiSummaryData {
  summary?: string
  ai_explanation?: string
}

interface ReportCardProps {
  report: MedicalReport
  onView?: (report: MedicalReport) => void
  onDelete?: (report: MedicalReport) => void
}

export function ReportCard({ report, onView, onDelete }: ReportCardProps) {
  const { t } = useTranslation()

  const handleDownload = async () => {
    if (!report.fileUrl) return
    const signedUrl = await getSignedReportUrl(report.fileUrl)
    if (signedUrl) {
      window.open(signedUrl, '_blank')
    }
  }

  const getStatusBadge = (status: MedicalReport['status']) => {
    switch (status) {
      case 'Normal':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF2E8] dark:bg-[#193833] px-2.5 py-0.5 text-[11px] font-bold text-[#123F3A] dark:text-[#DDF2E8] border border-[#237C70]/30">
            <CheckCircle2 className="h-3 w-3 text-[#237C70] dark:text-[#38A394]" /> {t('status.normal', 'Normal')}
          </span>
        )
      case 'Attention Required':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400" /> {t('status.attention', 'Attention Needed')}
          </span>
        )
      case 'Critical':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/60 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            <AlertOctagon className="h-3 w-3 text-rose-600" /> {t('status.critical', 'Critical')}
          </span>
        )
      case 'Pending AI Review':
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4EF] dark:bg-[#193833] px-2.5 py-0.5 text-[11px] font-semibold text-[#697873] dark:text-[#8FA69F] border border-[#E3EAE5]">
            <Clock className="h-3 w-3 text-[#237C70]" /> {t('status.processing', 'Processing')}
          </span>
        )
    }
  }

  const getCategoryColor = (category: MedicalReport['category']) => {
    switch (category) {
      case 'Blood Test':
        return 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900'
      case 'X-Ray / Imaging':
        return 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-900'
      case 'Prescription':
        return 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900'
      case 'ECG / Cardiology':
        return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900'
      default:
        return 'bg-[#EEF4EF] text-[#263633] dark:text-[#EEF4EF] border-[#E3EAE5]'
    }
  }

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 shadow-card hover:shadow-card-hover transition-all duration-200">
      <div>
        {/* Top bar: Category + Status */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getCategoryColor(report.category)}`}>
            <FileText className="h-3 w-3" />
            {report.category}
          </span>
          {getStatusBadge(report.status)}
        </div>

        {/* Report Title */}
        <h3 className="mt-3 text-base font-bold text-[#123F3A] dark:text-[#EEF4EF] leading-snug line-clamp-2">
          {report.title}
        </h3>

        {/* Meta Info */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#697873] dark:text-[#8FA69F]">
          <div className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-[#237C70] dark:text-[#38A394]" />
            <span className="font-semibold text-[#263633] dark:text-[#EEF4EF]">{report.memberName}</span>
          </div>
          {report.date && (
            <div className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[#697873]" />
              <span>{report.date}</span>
            </div>
          )}
          {report.doctorName && (
            <div className="flex items-center gap-1 truncate max-w-[160px]" title={report.doctorName}>
              <Stethoscope className="h-3.5 w-3.5 text-[#237C70]" />
              <span className="truncate">{report.doctorName}</span>
            </div>
          )}
          {report.hospitalName && (
            <div className="flex items-center gap-1 truncate max-w-[160px]" title={report.hospitalName}>
              <Building2 className="h-3.5 w-3.5 text-[#697873]" />
              <span className="truncate">{report.hospitalName}</span>
            </div>
          )}
        </div>

        {/* AI Diagnostic Summary Snippet */}
        {report.aiSummary && (
          <div className="mt-3.5 rounded-xl bg-[#EEF4EF] dark:bg-[#193833]/50 border border-[#E3EAE5] dark:border-white/5 p-3 text-xs leading-relaxed text-[#263633] dark:text-[#EEF4EF]/90">
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#237C70] dark:text-[#38A394] mb-1">
              <Sparkles className="h-3 w-3" />
              <span>Diagnostic Summary:</span>
            </div>
            <p className="line-clamp-2 italic text-[#697873] dark:text-[#8FA69F]">
              {typeof report.aiSummary === 'string'
                ? report.aiSummary
                : (report.aiSummary as unknown as AiSummaryData)?.summary ||
                  (report.aiSummary as unknown as AiSummaryData)?.ai_explanation ||
                  ''}
            </p>
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div className="mt-4 pt-3.5 border-t border-[#E3EAE5]/80 dark:border-white/5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onView && onView(report)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#237C70] hover:bg-[#123F3A] text-white px-4 py-1.5 text-xs font-semibold shadow-sm transition-all active:scale-[0.98]"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>View Report</span>
        </button>

        <div className="flex items-center gap-2">
          {report.fileUrl && (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#697873] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] transition-colors p-1"
              title="Download Original Document"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Original</span>
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(report)}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 p-1 transition-colors"
              title="Delete Document"
              aria-label="Delete Medical Document"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
