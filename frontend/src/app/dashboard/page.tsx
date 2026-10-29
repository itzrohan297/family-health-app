'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Users,
  FileText,
  Plus,
  Search,
  ShieldCheck,
  Activity,
  FileQuestion,
  RefreshCw,
  Stethoscope,
  AlertCircle,
  Sparkles,
} from 'lucide-react'

import { supabase } from '@/lib/supabase'
import {
  FamilyMember,
  MedicalReport,
} from '@/lib/mock-data'
import {
  fetchFamilyMembers,
  createFamilyMember,
  updateFamilyMember,
  deleteFamilyMember,
} from '@/lib/services/family-members'
import {
  fetchHealthReports,
  fetchHealthReportById,
  mapDbReportToExtractedRecord,
  getSignedReportUrl,
} from '@/lib/services/reports'

import { ExtractedMedicalRecord } from '@/lib/types/medical'
import { useTranslation } from '@/lib/i18n'

import { DashboardHeader } from '@/components/DashboardHeader'
import { Emergency108Bar } from '@/components/Emergency108Bar'
import { NearbyHospitalsCard } from '@/components/NearbyHospitalsCard'
import { FamilyMemberCard } from '@/components/FamilyMemberCard'
import { ReportCard } from '@/components/ReportCard'
import { UploadButton } from '@/components/UploadButton'
import { EmergencyQR } from '@/components/EmergencyQR'
import { AddMemberModal } from '@/components/AddMemberModal'
import { EditMemberModal } from '@/components/EditMemberModal'
import { DeleteMemberConfirmModal } from '@/components/DeleteMemberConfirmModal'
import { TraceableDocumentViewer } from '@/components/TraceableDocumentViewer'

export default function DashboardPage() {
  const { t } = useTranslation()

  // Auth User State
  const [userEmail, setUserEmail] = useState<string | null>(null)

  // Real Supabase Family Members State
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [isLoadingMembers, setIsLoadingMembers] = useState(true)
  const [membersError, setMembersError] = useState<string | null>(null)

  // Reports State
  const [reports, setReports] = useState<MedicalReport[]>([])
  const [isLoadingReports, setIsLoadingReports] = useState(true)

  // Filters & Search States
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [selectedMemberFilter, setSelectedMemberFilter] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Modals States
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false)
  const [memberToEdit, setMemberToEdit] = useState<FamilyMember | null>(null)
  const [memberToDelete, setMemberToDelete] = useState<FamilyMember | null>(null)
  const [selectedExtractedRecord, setSelectedExtractedRecord] = useState<ExtractedMedicalRecord | null>(null)

  // Time-based greeting helper
  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }

  // Fetch logged in user, Real Family Members & Health Reports from Supabase
  const handleRefresh = async () => {
    try {
      setIsLoadingMembers(true)
      setIsLoadingReports(true)
      setMembersError(null)
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserEmail(user.email || null)
        const realMembers = await fetchFamilyMembers()
        setFamilyMembers(realMembers)
        const realReports = await fetchHealthReports(undefined, realMembers)
        setReports(realReports)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load dashboard data from Supabase'
      console.error('Error fetching dashboard data:', err)
      setMembersError(msg)
    } finally {
      setIsLoadingMembers(false)
      setIsLoadingReports(false)
    }
  }

  useEffect(() => {
    let ignore = false
    async function initDashboard() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (ignore) return
        if (user) {
          setUserEmail(user.email || null)
          const realMembers = await fetchFamilyMembers()
          if (ignore) return
          setFamilyMembers(realMembers)

          const realReports = await fetchHealthReports(undefined, realMembers)
          if (!ignore) {
            setReports(realReports)
          }
        }
      } catch (err: unknown) {
        if (!ignore) {
          const msg = err instanceof Error ? err.message : 'Failed to load dashboard data from Supabase'
          console.error('Error fetching dashboard data:', err)
          setMembersError(msg)
        }
      } finally {
        if (!ignore) {
          setIsLoadingMembers(false)
          setIsLoadingReports(false)
        }
      }
    }
    initDashboard()
    return () => {
      ignore = true
    }
  }, [])

  // Family CRUD Handlers
  const handleAddMemberSubmit = async (payload: {
    name: string
    relation: string
    dateOfBirth?: string
    bloodGroup?: FamilyMember['bloodGroup']
    allergies?: string
    username?: string
  }) => {
    const created = await createFamilyMember(payload)
    setFamilyMembers((prev) => [created, ...prev])
  }

  const handleEditMemberSave = async (
    id: string,
    payload: {
      name: string
      relation: string
      dateOfBirth?: string
      bloodGroup: FamilyMember['bloodGroup']
      allergies?: string
      username?: string | null
      avatarUrl?: string | null
    }
  ) => {
    const updated = await updateFamilyMember(id, payload)
    setFamilyMembers((prev) => prev.map((m) => (m.id === id ? updated : m)))
  }

  const handleDeleteMemberConfirm = async (id: string) => {
    await deleteFamilyMember(id)
    setFamilyMembers((prev) => prev.filter((m) => m.id !== id))
  }

  const handleReportUploaded = (newReport: MedicalReport) => {
    setReports((prev) => [newReport, ...prev])
  }

  // Category mapping
  const categoryKeys: Record<string, string> = {
    'All': t('categories.all', 'All'),
    'Blood Test': t('categories.bloodTest', 'Blood Test'),
    'X-Ray / Imaging': t('categories.xray', 'X-Ray / Imaging'),
    'Prescription': t('categories.prescription', 'Prescription'),
    'ECG / Cardiology': t('categories.ecg', 'ECG / Cardiology'),
    'Lab Result': t('categories.labResult', 'Lab Result'),
  }

  const categories = ['All', 'Blood Test', 'X-Ray / Imaging', 'Prescription', 'ECG / Cardiology', 'Lab Result']

  // Filtered Reports
  const filteredReports = reports.filter((rep) => {
    const matchesCategory = selectedCategory === 'All' || rep.category === selectedCategory
    const matchesMember = selectedMemberFilter === 'All' || rep.memberId === selectedMemberFilter
    const matchesSearch =
      searchQuery === '' ||
      rep.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rep.memberName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rep.aiSummary.toLowerCase().includes(searchQuery.toLowerCase())

    return matchesCategory && matchesMember && matchesSearch
  })

  // Helper to load complete ExtractedMedicalRecord for any selected report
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

  const userDisplayName = userEmail ? userEmail.split('@')[0] : 'Family'
  const attentionCount = reports.filter((r) => r.status === 'Attention Required').length

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      {/* Header Navigation */}
      <DashboardHeader userEmail={userEmail} />

      {/* Main Content Area */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 pb-28 lg:pb-8 sm:px-6 lg:px-8 space-y-8">
        {/* ONE-TAP EMERGENCY 108 & 112 RESPONSE BAR */}
        <Emergency108Bar />

        {/* NEW SOPHISTICATED HERO SECTION: 2-COLUMN BALANCED LAYOUT */}
        <section className="relative overflow-hidden rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-8 lg:p-10 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Reassuring Personalized Greeting & Primary Actions */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#DDF2E8] dark:bg-[#193833] px-3 py-1 text-xs font-bold text-[#123F3A] dark:text-[#DDF2E8] border border-[#237C70]/20">
                <Sparkles className="h-3.5 w-3.5 text-[#237C70] dark:text-[#38A394]" />
                <span>A Calm, Intelligent Healthcare Sanctuary</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#123F3A] dark:text-[#EEF4EF] leading-tight">
                  {getGreeting()},{' '}
                  <span className="text-[#237C70] dark:text-[#38A394] capitalize">{userDisplayName}</span>
                </h1>
                <p className="text-sm sm:text-base text-[#697873] dark:text-[#8FA69F] leading-relaxed max-w-xl">
                  Centralized medical records, verified clinical OCR extractions, and coordinated healthcare for your entire family in one secure sanctuary.
                </p>
              </div>

              {/* Two Direct Primary Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {/* Primary Action 1: Upload Medical Report */}
                <UploadButton members={familyMembers} onReportUploaded={handleReportUploaded} />

                {/* Primary Action 2: Add Family Member */}
                <button
                  type="button"
                  onClick={() => setIsAddMemberOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#EEF4EF] dark:bg-[#16332E] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#DDF2E8] dark:hover:bg-[#193833] transition-all shadow-sm"
                >
                  <Plus className="h-4 w-4 text-[#237C70] dark:text-[#38A394]" />
                  <span>{t('banner.addMember', 'Add Family Member')}</span>
                </button>

                {/* Emergency QR Modal Action */}
                <EmergencyQR members={familyMembers} />
              </div>
            </div>

            {/* Right Column: Serene Healthcare Atrium Illustration / Photography */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl overflow-hidden border border-[#E3EAE5] dark:border-white/10 shadow-lg aspect-[16/10] bg-gradient-to-tr from-[#EEF4EF] to-[#FAF9F6]">
                <Image
                  src="/images/hospital-atrium.svg"
                  alt="Calm, sunlit healthcare sanctuary interior with botanical indoor garden"
                  fill
                  sizes="(max-width: 1024px) 100vw, 420px"
                  className="object-cover"
                  priority
                />
                {/* Ambient Soft Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#123F3A]/40 via-transparent to-transparent pointer-events-none" />

                {/* Floating Glassmorphism Status Badge */}
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-white/90 dark:bg-[#122825]/90 backdrop-blur-md p-2.5 border border-white/60 dark:border-white/10 shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <span className="text-[11px] font-bold text-[#123F3A] dark:text-[#EEF4EF] truncate">
                      Private Vault Active
                    </span>
                  </div>
                  <span className="text-[10px] font-medium text-[#697873] dark:text-[#8FA69F] shrink-0 font-mono">
                    AES-256 • RLS Guarded
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* OVERVIEW CARDS: 4 COMPACT, BALANCED METRIC CARDS */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Family Members */}
          <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 shadow-sm card-hover-lift">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#697873] dark:text-[#8FA69F]">
                {t('banner.familyMembers', 'Family Members')}
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-[#123F3A] dark:text-[#EEF4EF]">{familyMembers.length}</p>
            <p className="text-[11px] text-[#697873] dark:text-[#8FA69F] mt-1">Active Profiles Managed</p>
          </div>

          {/* Card 2: Medical Reports */}
          <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 shadow-sm card-hover-lift">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#697873] dark:text-[#8FA69F]">
                {t('banner.medicalReports', 'Medical Reports')}
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4EF] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
                <FileText className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-[#123F3A] dark:text-[#EEF4EF]">{reports.length}</p>
            <p className="text-[11px] text-[#697873] dark:text-[#8FA69F] mt-1">Digitized &amp; OCR Verified</p>
          </div>

          {/* Card 3: Attention Items (Real count) */}
          <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 shadow-sm card-hover-lift">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#697873] dark:text-[#8FA69F]">
                {t('banner.attentionItems', 'Attention Items')}
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
                <Activity className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-[#123F3A] dark:text-[#EEF4EF]">{attentionCount}</p>
            <p className="text-[11px] text-[#697873] dark:text-[#8FA69F] mt-1">
              {attentionCount === 0 ? 'All values within range' : 'Requires Clinical Review'}
            </p>
          </div>

          {/* Card 4: Vault Security (Truthful status, no fake percentage) */}
          <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 shadow-sm card-hover-lift">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#697873] dark:text-[#8FA69F]">
                {t('banner.vaultSecurity', 'Vault Security')}
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>
            <p className="text-xl font-extrabold text-[#123F3A] dark:text-[#EEF4EF]">Encrypted</p>
            <p className="text-[11px] text-[#697873] dark:text-[#8FA69F] mt-1">Row Level Security Active</p>
          </div>
        </section>

        {/* FAMILY MEMBERS SECTION */}
        <section className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-[#123F3A] dark:text-[#EEF4EF] tracking-tight">
                  {t('members.title', 'Family Members')}
                </h2>
                <span className="rounded-full bg-[#DDF2E8] dark:bg-[#193833] px-2.5 py-0.5 text-xs font-bold text-[#123F3A] dark:text-[#DDF2E8] border border-[#237C70]/20">
                  {familyMembers.length} {t('members.active', 'Active')}
                </span>
              </div>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                {t('members.subtitle', 'Select a family member to filter records or view clinical profile details.')}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-3 py-1.5 text-xs font-medium text-[#697873] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] hover:bg-[#EEF4EF] transition-all"
                title="Refresh Records"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAddMemberOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#237C70] hover:bg-[#123F3A] text-white px-3.5 py-2 text-xs font-bold transition-all shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('members.add', 'Add Member')}</span>
              </button>
            </div>
          </div>

          {/* Loading / Error / Grid / Empty States */}
          {isLoadingMembers ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-12 text-center">
              <RefreshCw className="h-6 w-6 text-[#237C70] animate-spin mb-2" />
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                {t('members.loadingMembers', 'Loading family members...')}
              </p>
            </div>
          ) : membersError ? (
            <div className="flex items-center justify-between rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-800 dark:text-rose-300">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{membersError}</span>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                className="underline font-bold"
              >
                Retry
              </button>
            </div>
          ) : familyMembers.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {familyMembers.map((member) => (
                <FamilyMemberCard
                  key={member.id}
                  member={member}
                  onSelect={(m) => setSelectedMemberFilter(selectedMemberFilter === m.id ? 'All' : m.id)}
                  onEdit={(m) => setMemberToEdit(m)}
                  onDelete={(m) => setMemberToDelete(m)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#E3EAE5] dark:border-white/10 bg-white/50 dark:bg-[#122825]/50 p-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] mb-3">
                <Users className="h-7 w-7" />
              </div>
              <h3 className="text-base font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                {t('members.noMembersTitle', 'No Family Members Added')}
              </h3>
              <p className="mt-1 text-xs text-[#697873] dark:text-[#8FA69F] max-w-sm">
                {t('members.noMembersSubtitle', 'Create profiles for yourself, spouse, children, or elderly parents to organize medical records.')}
              </p>
              <button
                type="button"
                onClick={() => setIsAddMemberOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#237C70] px-4 py-2 text-xs font-bold text-white hover:bg-[#123F3A] shadow-md transition-all"
              >
                <Plus className="h-4 w-4" /> {t('members.addFirst', 'Add First Family Member')}
              </button>
            </div>
          )}
        </section>

        {/* NEARBY HOSPITALS & GOOGLE MAPS NAVIGATION */}
        <NearbyHospitalsCard />

        {/* RECENT MEDICAL REPORTS SECTION */}
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-[#123F3A] dark:text-[#EEF4EF] tracking-tight">
                  {t('reports.title', 'Recent Medical Reports')}
                </h2>
                <span className="rounded-full bg-[#DDF2E8] dark:bg-[#193833] px-2.5 py-0.5 text-xs font-bold text-[#123F3A] dark:text-[#DDF2E8] border border-[#237C70]/20">
                  {filteredReports.length} {t('reports.shown', 'Shown')}
                </span>
              </div>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                {t('reports.subtitle', 'Blood tests, imaging, prescriptions, and diagnostic records with OCR extractions.')}
              </p>
            </div>

            {/* Search & Member Filter */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#697873]" />
                <input
                  type="text"
                  placeholder={t('reports.searchPlaceholder', 'Search reports or doctors...')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] pl-9 pr-3 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] placeholder:text-[#697873] focus:border-[#237C70] focus:outline-none shadow-sm"
                />
              </div>

              <select
                value={selectedMemberFilter}
                onChange={(e) => setSelectedMemberFilter(e.target.value)}
                className="rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-3 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none shadow-sm font-medium"
              >
                <option value="All">{t('reports.allMembers', 'All Family Members')}</option>
                {familyMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  selectedCategory === cat
                    ? 'bg-[#123F3A] text-white dark:bg-[#237C70] shadow-sm'
                    : 'bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 text-[#697873] dark:text-[#8FA69F] hover:bg-[#EEF4EF] hover:text-[#123F3A]'
                }`}
              >
                {categoryKeys[cat] || cat}
              </button>
            ))}
          </div>

          {/* Reports Grid or Filter Empty State */}
          {isLoadingReports ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-12 text-center">
              <RefreshCw className="h-6 w-6 text-[#237C70] animate-spin mb-2" />
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                {t('reports.loadingReports', 'Loading medical documents...')}
              </p>
            </div>
          ) : filteredReports.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredReports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  onView={(r) => handleViewReport(r)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#E3EAE5] dark:border-white/10 bg-white/50 dark:bg-[#122825]/50 p-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF4EF] dark:bg-[#193833] text-[#697873] mb-3">
                <FileQuestion className="h-7 w-7 text-[#237C70]" />
              </div>
              <h3 className="text-base font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                {t('reports.noReportsTitle', 'No Medical Reports Found')}
              </h3>
              <p className="mt-1 text-xs text-[#697873] dark:text-[#8FA69F] max-w-sm">
                {t('reports.noReportsSubtitle', 'No medical records match your current filters. Try resetting search or category filter.')}
              </p>
              {(searchQuery || selectedCategory !== 'All' || selectedMemberFilter !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedCategory('All')
                    setSelectedMemberFilter('All')
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#237C70] hover:underline"
                >
                  <RefreshCw className="h-3 w-3" /> {t('reports.resetFilters', 'Reset Filters')}
                </button>
              )}
            </div>
          )}
        </section>

        {/* HEALTH QUICK ACTIONS WORKSPACE */}
        <section className="rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                {t('quickActions.title', 'Health Quick Actions')}
              </h3>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                Fast shortcuts for document processing, prescription scanning, and profile management
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <UploadButton members={familyMembers} onReportUploaded={handleReportUploaded} variant="card" />

            <Link
              href="/dashboard/medicines/scanner"
              className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E3EAE5] dark:border-white/10 p-6 text-center hover:border-[#237C70] hover:bg-[#DDF2E8]/20 transition-all cursor-pointer card-hover-lift"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] group-hover:scale-105 transition-transform">
                <Stethoscope className="h-6 w-6" />
              </div>
              <h4 className="mt-3 font-bold text-[#123F3A] dark:text-[#EEF4EF] text-sm">
                {t('quickActions.scanTitle', 'Scan Medicine / Rx')}
              </h4>
              <p className="mt-1 text-xs text-[#697873] dark:text-[#8FA69F] max-w-xs">
                {t('quickActions.scanSubtitle', 'Scan prescription label or pill packet to extract dosage schedule')}
              </p>
            </Link>

            <div
              onClick={() => setIsAddMemberOpen(true)}
              className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E3EAE5] dark:border-white/10 p-6 text-center hover:border-[#237C70] hover:bg-[#DDF2E8]/20 transition-all cursor-pointer card-hover-lift"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4EF] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] group-hover:scale-105 transition-transform">
                <Users className="h-6 w-6" />
              </div>
              <h4 className="mt-3 font-bold text-[#123F3A] dark:text-[#EEF4EF] text-sm">
                {t('quickActions.addMemberTitle', 'Add Family Member')}
              </h4>
              <p className="mt-1 text-xs text-[#697873] dark:text-[#8FA69F] max-w-xs">
                {t('quickActions.addMemberSubtitle', 'Create new family profile with vitals, allergies, & contacts')}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Add Member Modal */}
      <AddMemberModal
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
        onAddMember={handleAddMemberSubmit}
      />

      {/* Edit Member Modal */}
      <EditMemberModal
        member={memberToEdit}
        isOpen={!!memberToEdit}
        onClose={() => setMemberToEdit(null)}
        onSave={handleEditMemberSave}
      />

      {/* Delete Member Confirmation Modal */}
      <DeleteMemberConfirmModal
        member={memberToDelete}
        isOpen={!!memberToDelete}
        onClose={() => setMemberToDelete(null)}
        onConfirmDelete={handleDeleteMemberConfirm}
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
