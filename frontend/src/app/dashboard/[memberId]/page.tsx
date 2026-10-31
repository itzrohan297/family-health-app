'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Droplet,
  AlertCircle,
  FileText,
  Pill,
  Pencil,
  Trash2,
  RefreshCw,
} from 'lucide-react'

import { fetchFamilyMemberById, updateFamilyMember, deleteFamilyMember } from '@/lib/services/family-members'
import {
  fetchHealthReports,
  fetchHealthReportById,
  mapDbReportToExtractedRecord,
  getSignedReportUrl,
} from '@/lib/services/reports'
import { FamilyMember, MedicalReport } from '@/lib/mock-data'
import { ExtractedMedicalRecord } from '@/lib/types/medical'
import { useTranslation } from '@/lib/i18n'
import { DashboardHeader } from '@/components/DashboardHeader'
import { EditMemberModal } from '@/components/EditMemberModal'
import { DeleteMemberConfirmModal } from '@/components/DeleteMemberConfirmModal'
import { UploadButton } from '@/components/UploadButton'
import { ReportCard } from '@/components/ReportCard'
import { TraceableDocumentViewer } from '@/components/TraceableDocumentViewer'

export default function MemberDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { t } = useTranslation()
  const memberId = params.memberId as string

  const [member, setMember] = useState<FamilyMember | null>(null)
  const [reports, setReports] = useState<MedicalReport[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingReports, setIsLoadingReports] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Modals & Viewers
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [selectedExtractedRecord, setSelectedExtractedRecord] = useState<ExtractedMedicalRecord | null>(null)

  useEffect(() => {
    let ignore = false
    async function loadData() {
      if (!memberId) return
      try {
        setIsLoading(true)
        setIsLoadingReports(true)
        setErrorMsg(null)

        const [data, memberReports] = await Promise.all([
          fetchFamilyMemberById(memberId),
          fetchHealthReports(memberId),
        ])

        if (!ignore) {
          if (!data) {
            setErrorMsg('Family member not found or access denied.')
          } else {
            setMember(data)
            setReports(memberReports)
          }
        }
      } catch (err: unknown) {
        if (!ignore) {
          const msg = err instanceof Error ? err.message : 'Failed to load member profile.'
          console.error('Error fetching member detail:', err)
          setErrorMsg(msg)
        }
      } finally {
        if (!ignore) {
          setIsLoading(false)
          setIsLoadingReports(false)
        }
      }
    }
    loadData()
    return () => {
      ignore = true
    }
  }, [memberId])

  const handleEditSave = async (
    id: string,
    payload: {
      name: string
      relation: string
      dateOfBirth?: string
      bloodGroup: FamilyMember['bloodGroup']
      allergies?: string
    }
  ) => {
    const updated = await updateFamilyMember(id, payload)
    setMember(updated)
  }

  const handleDeleteConfirm = async (id: string) => {
    await deleteFamilyMember(id)
    router.push('/dashboard')
  }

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
      console.error('Error fetching report detail for viewer:', err)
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

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      <DashboardHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Back Link */}
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#697873] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] transition-colors"
          >
            <ArrowLeft className="h-4 w-4 text-[#237C70]" />
            <span>{t('navigation.backToDashboard', 'Back to Family Sanctuary')}</span>
          </Link>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-12 text-center shadow-card">
            <RefreshCw className="h-6 w-6 text-[#237C70] animate-spin mb-2" />
            <p className="text-xs text-[#697873] dark:text-[#8FA69F]">Loading family member profile...</p>
          </div>
        ) : errorMsg ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-xs text-rose-700 dark:text-rose-400 space-y-3 shadow-card">
            <AlertCircle className="h-8 w-8 text-rose-500 mx-auto" />
            <p className="font-semibold text-sm">{errorMsg}</p>
            <Link
              href="/dashboard"
              className="inline-block rounded-full bg-[#DC2626] px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700 active:scale-[0.98] transition-transform"
            >
              Return to Dashboard
            </Link>
          </div>
        ) : member && (
          <>
            {/* Header Profile Card */}
            <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#123F3A] to-[#237C70] text-[#DDF2E8] font-bold text-xl shadow-sm border border-[#237C70]/30">
                  {member.name.substring(0, 2).toUpperCase()}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl font-bold tracking-tight text-[#123F3A] dark:text-[#EEF4EF]">{member.name}</h1>
                    <span className="rounded-full bg-[#DDF2E8] dark:bg-[#193833] border border-[#237C70]/20 px-2.5 py-0.5 text-xs font-semibold text-[#237C70] dark:text-[#38A394]">
                      {t(`relationships.${member.relationship.toLowerCase()}`, member.relationship)}
                    </span>
                    <span className="rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200/50 px-2.5 py-0.5 text-xs font-bold text-[#DC2626] dark:text-red-400 flex items-center gap-1">
                      <Droplet className="h-3.5 w-3.5 fill-[#DC2626]" /> {member.bloodGroup}
                    </span>
                  </div>
                  <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                    Age: <strong className="text-[#123F3A] dark:text-[#EEF4EF]">{member.age > 0 ? `${member.age} yrs` : 'N/A'}</strong> • DOB: {member.dateOfBirth || 'Not provided'}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                <UploadButton
                  members={[member]}
                  defaultMemberId={member.id}
                  onReportUploaded={handleReportUploaded}
                />
                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-[#EEF4EF] dark:bg-[#1A3833] px-4 py-2.5 text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#DDF2E8] dark:hover:bg-[#193833] transition-all active:scale-[0.98] shadow-sm"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#237C70]" /> Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => setIsDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 transition-all active:scale-[0.98]"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" /> Delete Profile
                </button>
              </div>
            </div>

            {/* Allergies & Medical Conditions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 space-y-2 shadow-card">
                <h3 className="text-xs font-bold text-[#DC2626] dark:text-rose-400 uppercase tracking-wider">
                  Known Allergies
                </h3>
                {member.allergies && member.allergies.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {member.allergies.map((alg, idx) => (
                      <span key={idx} className="rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200/50 px-2.5 py-0.5 text-xs font-medium text-[#DC2626] dark:text-rose-400">
                        {alg}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#697873] dark:text-[#8FA69F] italic">No known drug/food allergies recorded.</p>
                )}
              </div>

              <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 space-y-2 shadow-card">
                <h3 className="text-xs font-bold text-[#E8B45A] uppercase tracking-wider">
                  Pre-Existing Conditions
                </h3>
                {member.conditions && member.conditions.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {member.conditions.map((cond, idx) => (
                      <span key={idx} className="rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200/50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-400">
                        {cond}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#697873] dark:text-[#8FA69F] italic">No chronic medical conditions recorded.</p>
                )}
              </div>
            </div>

            {/* Medical Reports Section for Member */}
            <section className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF] tracking-tight">Medical Documents ({reports.length})</h2>
                </div>
              </div>

              {isLoadingReports ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-10 text-center shadow-card">
                  <RefreshCw className="h-6 w-6 text-[#237C70] animate-spin mb-2" />
                  <p className="text-xs text-[#697873] dark:text-[#8FA69F]">Loading medical documents...</p>
                </div>
              ) : reports.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {reports.map((report) => (
                    <ReportCard
                      key={report.id}
                      report={report}
                      onView={(r) => handleViewReport(r)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-8 text-center space-y-4 shadow-card">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] mx-auto text-[#237C70]">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#123F3A] dark:text-[#EEF4EF]">No Medical Documents Yet</h3>
                    <p className="text-xs text-[#697873] dark:text-[#8FA69F] max-w-sm mx-auto mt-1">
                      {t('members.noReportsForMember', 'No medical reports or prescriptions uploaded for this family member yet.')}
                    </p>
                  </div>
                  <UploadButton
                    members={[member]}
                    defaultMemberId={member.id}
                    onReportUploaded={handleReportUploaded}
                  />
                </div>
              )}
            </section>

            {/* Member Health Sections Navigation */}
            <section className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF] tracking-tight">Health Records &amp; Modules</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Link
                  href={`/dashboard/medicines?member_id=${member.id}`}
                  className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 space-y-1 hover:border-[#237C70]/40 shadow-card hover:shadow-card-hover transition"
                >
                  <div className="flex items-center gap-2 font-semibold text-xs text-[#123F3A] dark:text-[#EEF4EF]">
                    <Pill className="h-4 w-4 text-[#E8B45A]" /> Prescribed Medications
                  </div>
                  <p className="text-[11px] text-[#697873] dark:text-[#8FA69F]">View detected &amp; active medicines for {member.name}.</p>
                </Link>

                <Link
                  href={`/dashboard/metrics?member_id=${member.id}`}
                  className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 space-y-1 hover:border-[#237C70]/40 shadow-card hover:shadow-card-hover transition"
                >
                  <div className="flex items-center gap-2 font-semibold text-xs text-[#123F3A] dark:text-[#EEF4EF]">
                    <Droplet className="h-4 w-4 text-[#237C70]" /> Health Metrics &amp; Trends
                  </div>
                  <p className="text-[11px] text-[#697873] dark:text-[#8FA69F]">Historical blood test &amp; vital measurements over time.</p>
                </Link>

                <Link
                  href={`/dashboard/timeline?member_id=${member.id}`}
                  className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 space-y-1 hover:border-[#237C70]/40 shadow-card hover:shadow-card-hover transition"
                >
                  <div className="flex items-center gap-2 font-semibold text-xs text-[#123F3A] dark:text-[#EEF4EF]">
                    <FileText className="h-4 w-4 text-[#237C70]" /> Family Health Timeline
                  </div>
                  <p className="text-[11px] text-[#697873] dark:text-[#8FA69F]">Chronological medical history &amp; report events.</p>
                </Link>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Edit Modal */}
      <EditMemberModal
        member={member}
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSave={handleEditSave}
      />

      {/* Delete Confirmation Modal */}
      <DeleteMemberConfirmModal
        member={member}
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirmDelete={handleDeleteConfirm}
      />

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
