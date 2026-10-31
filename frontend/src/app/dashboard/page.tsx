'use client'

import { useState, useEffect } from 'react'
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
  HeartPulse,
  Droplet,
  Pill,
  Camera,
  Clock,
  ArrowRight,
  UploadCloud,
  Sparkles,
  QrCode,
  ShieldAlert,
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
import { FamilyMemoryCard } from '@/components/FamilyMemoryCard'
import { FamilyPhotoStudio } from '@/components/FamilyPhotoStudio'
import { ReportCard } from '@/components/ReportCard'
import { UploadButton } from '@/components/UploadButton'
import { AddMemberModal } from '@/components/AddMemberModal'
import { EditMemberModal } from '@/components/EditMemberModal'
import { DeleteMemberConfirmModal } from '@/components/DeleteMemberConfirmModal'
import { TraceableDocumentViewer } from '@/components/TraceableDocumentViewer'
import { LogVitalModal } from '@/components/LogVitalModal'
import { fetchUserProfile, PROFILE_UPDATED_EVENT, UserProfile } from '@/lib/services/user-profile'

interface RawVitalRow {
  id: string
  member_id: string
  metric_name: string
  metric_value: string
  unit: string
  reference_range?: string | null
  test_date?: string | null
  created_at?: string
}

interface RawMedicineRow {
  id: string
  member_id: string
  medicine_name: string
  generic_name?: string
  strength?: string | null
  dosage?: string | null
  instructions?: string | null
  frequency?: string | null
  is_active: boolean
  reminders?: string[]
}

export default function DashboardPage() {
  const { t } = useTranslation()

  // Auth User State
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [isStudioOpen, setIsStudioOpen] = useState(false)

  // Real Supabase Family Members State
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [isLoadingMembers, setIsLoadingMembers] = useState(true)
  const [membersError, setMembersError] = useState<string | null>(null)

  // Reports State
  const [reports, setReports] = useState<MedicalReport[]>([])
  const [isLoadingReports, setIsLoadingReports] = useState(true)

  // Real Vitals & Medicines State
  const [vitalsList, setVitalsList] = useState<RawVitalRow[]>([])
  const [activeMedicines, setActiveMedicines] = useState<RawMedicineRow[]>([])
  const [isLoadingVitals, setIsLoadingVitals] = useState(true)

  // Filters & Search States
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [selectedMemberFilter, setSelectedMemberFilter] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Modals States
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false)
  const [isLogVitalOpen, setIsLogVitalOpen] = useState(false)
  const [memberToEdit, setMemberToEdit] = useState<FamilyMember | null>(null)
  const [memberToDelete, setMemberToDelete] = useState<FamilyMember | null>(null)
  const [selectedExtractedRecord, setSelectedExtractedRecord] = useState<ExtractedMedicalRecord | null>(null)

  // Fetch logged in user, Real Family Members, Vitals & Health Reports from Supabase
  const handleRefresh = async () => {
    try {
      setIsLoadingMembers(true)
      setIsLoadingReports(true)
      setIsLoadingVitals(true)
      setMembersError(null)

      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserEmail(user.email || null)
        const prof = await fetchUserProfile()
        setUserProfile(prof)

        const realMembers = await fetchFamilyMembers()
        setFamilyMembers(realMembers)

        const realReports = await fetchHealthReports(undefined, realMembers)
        setReports(realReports)

        // Fetch real vitals
        const { data: vitalsData } = await supabase
          .from('health_metrics')
          .select('*')
          .order('test_date', { ascending: false })
          .limit(40)
        if (vitalsData) {
          setVitalsList(vitalsData as RawVitalRow[])
        }

        // Fetch real active medicines
        const { data: medsData } = await supabase
          .from('medicines')
          .select('*')
          .eq('is_active', true)
        if (medsData) {
          setActiveMedicines(medsData as RawMedicineRow[])
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load dashboard data from Supabase'
      console.error('Error fetching dashboard data:', err)
      setMembersError(msg)
    } finally {
      setIsLoadingMembers(false)
      setIsLoadingReports(false)
      setIsLoadingVitals(false)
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
          const prof = await fetchUserProfile()
          if (!ignore) setUserProfile(prof)

          const realMembers = await fetchFamilyMembers()
          if (ignore) return
          setFamilyMembers(realMembers)

          const realReports = await fetchHealthReports(undefined, realMembers)
          if (!ignore) {
            setReports(realReports)
          }

          // Fetch real vitals from Supabase
          const { data: vitalsData } = await supabase
            .from('health_metrics')
            .select('*')
            .order('test_date', { ascending: false })
            .limit(40)
          if (!ignore && vitalsData) {
            setVitalsList(vitalsData as RawVitalRow[])
          }

          // Fetch real active medicines
          const { data: medsData } = await supabase
            .from('medicines')
            .select('*')
            .eq('is_active', true)
          if (!ignore && medsData) {
            setActiveMedicines(medsData as RawMedicineRow[])
          }
        } else if (process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
          const { INITIAL_FAMILY_MEMBERS: mockMems, INITIAL_REPORTS: mockReps } = await import('@/lib/mock-data')
          if (!ignore) {
            setUserEmail('rajesh.sharma@healthvault.org')
            setFamilyMembers(mockMems)
            setReports(mockReps)
            setActiveMedicines([
              { id: 'm1', member_id: 'mem-1', medicine_name: 'Metformin 500mg', dosage: '1 tablet twice daily', frequency: 'Twice daily', instructions: 'After food', is_active: true },
              { id: 'm2', member_id: 'mem-1', medicine_name: 'Telmisartan 40mg', dosage: '1 tablet once daily', frequency: 'Morning', instructions: 'With water', is_active: true }
            ])
            setVitalsList([
              { id: 'v1', member_id: 'mem-1', metric_name: 'Blood Pressure', metric_value: '120/80', unit: 'mmHg', test_date: new Date().toISOString() },
              { id: 'v2', member_id: 'mem-1', metric_name: 'Fasting Blood Glucose', metric_value: '98', unit: 'mg/dL', test_date: new Date().toISOString() }
            ])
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
          setIsLoadingVitals(false)
        }
      }
    }
    initDashboard()

    const handleProfileUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<UserProfile>
      if (customEvent.detail) {
        setUserProfile(customEvent.detail)
      }
    }

    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate)

    return () => {
      ignore = true
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate)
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
    if (selectedMemberFilter === id) {
      setSelectedMemberFilter('All')
    }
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

  // Filtered Vitals
  const filteredVitals = selectedMemberFilter === 'All'
    ? vitalsList
    : vitalsList.filter((v) => v.member_id === selectedMemberFilter)

  // Find latest BP and Glucose
  const latestBp = filteredVitals.find((v) =>
    v.metric_name.toLowerCase().includes('blood pressure') ||
    v.metric_name.toLowerCase().includes('bp')
  )

  const latestGlucose = filteredVitals.find((v) =>
    v.metric_name.toLowerCase().includes('glucose') ||
    v.metric_name.toLowerCase().includes('sugar')
  )

  // Clinical AHA BP Category Calculation
  function getAhaBpCategory(valStr?: string | null) {
    if (!valStr) return null
    const parts = valStr.split('/')
    if (parts.length !== 2) return null
    const sys = parseInt(parts[0], 10)
    const dia = parseInt(parts[1], 10)
    if (isNaN(sys) || isNaN(dia)) return null

    if (sys > 180 || dia > 120) {
      return { category: 'Hypertensive Crisis', badge: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300', target: '<120/<80 mmHg' }
    }
    if (sys >= 140 || dia >= 90) {
      return { category: 'Stage 2 HTN', badge: 'bg-orange-50 text-orange-700 border-orange-300 dark:bg-orange-950/50 dark:text-orange-300', target: '<120/<80 mmHg' }
    }
    if (sys >= 130 || dia >= 80) {
      return { category: 'Stage 1 HTN', badge: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300', target: '<120/<80 mmHg' }
    }
    if (sys >= 120 && dia < 80) {
      return { category: 'Elevated', badge: 'bg-yellow-50 text-yellow-700 border-yellow-300 dark:bg-yellow-950/50 dark:text-yellow-300', target: '<120/<80 mmHg' }
    }
    return { category: 'Normal', badge: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300', target: '<120/<80 mmHg' }
  }

  // Clinical ADA Glucose Category Calculation
  function getAdaGlucoseCategory(valStr?: string | null) {
    if (!valStr) return null
    const num = parseFloat(valStr)
    if (isNaN(num)) return null

    if (num < 70) {
      return { category: 'Hypoglycemia', badge: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300', target: '70–99 mg/dL' }
    }
    if (num >= 126) {
      return { category: 'High (Diabetes)', badge: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300', target: '70–99 mg/dL' }
    }
    if (num >= 100) {
      return { category: 'Pre-diabetes', badge: 'bg-yellow-50 text-yellow-700 border-yellow-300 dark:bg-yellow-950/50 dark:text-yellow-300', target: '70–99 mg/dL' }
    }
    return { category: 'Normal Fasting', badge: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300', target: '70–99 mg/dL' }
  }

  const bpStatus = getAhaBpCategory(latestBp?.metric_value)
  const glucoseStatus = getAdaGlucoseCategory(latestGlucose?.metric_value)

  // Filtered Active Medicines
  const filteredMedicines = selectedMemberFilter === 'All'
    ? activeMedicines
    : activeMedicines.filter((m) => m.member_id === selectedMemberFilter)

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

  // Greeting and date
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const formattedDate = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const attentionCount = reports.filter((r) => r.status === 'Attention Required').length
  const activeMemberObj = familyMembers.find((m) => m.id === selectedMemberFilter)

  return (
    <div className="min-h-screen bg-[#F7F1E8] dark:bg-[#122825] text-[#1D1D1F] dark:text-[#EEF4EF] flex flex-col font-sans">
      {/* 1. Header Navigation */}
      <DashboardHeader userEmail={userEmail} userName={userProfile?.displayName} />

      {/* Main Content Area with Clean Hierarchy */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 pb-28 lg:pb-12 sm:px-6 lg:px-8 space-y-6">
        {/* 2. ONE-TAP EMERGENCY 108 & 112 TELEPHONY RESPONSE BAR */}
        <Emergency108Bar />

        {/* 3. PERSONAL GREETING & HEADER SUMMARY (Apple & Oura Minimalism) */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-1">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tracking-wide uppercase text-[#006241] dark:text-[#38A394] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                {formattedDate}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF] mt-0.5">
              {greeting}, {userProfile?.displayName || 'Family Member'}
            </h1>
            <p className="text-xs sm:text-sm text-[#64666A] dark:text-[#8FA69F] mt-0.5">
              Welcome to your private healthcare sanctuary. Real records, verified medicines &amp; vitals in one safe place.
            </p>
          </div>

          {/* Quick Header Actions (Starbucks / Wise Pills) */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/dashboard/medicines/scanner"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#006241] hover:bg-[#004e34] text-white text-xs font-semibold shadow-sm active:scale-95 transition-transform"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Scan Medicine</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsLogVitalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] text-xs font-semibold text-[#1D1D1F] dark:text-[#EEF4EF] hover:bg-[#EEF4EF] active:scale-95 transition-transform shadow-sm"
            >
              <Activity className="h-3.5 w-3.5 text-[#006241] dark:text-[#38A394]" />
              <span>Log Vital</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              className="p-2 rounded-full border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] text-[#64666A] hover:text-[#006241] active:scale-95 transition-transform shadow-sm"
              title="Refresh Dashboard"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4. SELECTED FAMILY MEMBER SWITCHER (Oura & Notion Interactive Pill Bar) */}
        <section aria-label="Family Member Selection" className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#64666A] dark:text-[#8FA69F]">
            <span>Viewing Healthcare Records For:</span>
            {activeMemberObj && (
              <span className="text-[#006241] dark:text-[#38A394]">
                {activeMemberObj.name} ({activeMemberObj.relationship || 'Member'})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {/* All Family Option */}
            <button
              type="button"
              onClick={() => setSelectedMemberFilter('All')}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all active:scale-95 ${
                selectedMemberFilter === 'All'
                  ? 'bg-[#006241] text-white shadow-sm'
                  : 'bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 text-[#1D1D1F] dark:text-[#EEF4EF] hover:bg-[#EEF4EF]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>All Family ({familyMembers.length})</span>
            </button>

            {/* Individual Family Members */}
            {familyMembers.map((m) => {
              const isSelected = selectedMemberFilter === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMemberFilter(m.id)}
                  className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 ${
                    isSelected
                      ? 'bg-[#006241] text-white shadow-sm'
                      : 'bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 text-[#1D1D1F] dark:text-[#EEF4EF] hover:bg-[#EEF4EF]'
                  }`}
                >
                  <div className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-[#E3FAF2] text-[#006241]'
                  }`}>
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <span>{m.name}</span>
                  <span className={`text-[10px] opacity-75 font-normal`}>
                    ({m.relationship || 'Member'})
                  </span>
                </button>
              )
            })}

            {/* Quick Add Member Pill */}
            <button
              type="button"
              onClick={() => setIsAddMemberOpen(true)}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-dashed border-[#006241]/40 text-[#006241] dark:text-[#38A394] hover:bg-[#E3FAF2]/50 text-xs font-semibold transition-colors active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Member</span>
            </button>
          </div>
        </section>

        {/* 5. FAMILY HEALTH OVERVIEW: 4 DATA-DRIVEN METRIC CARDS (Wise & NerdWallet Precision) */}
        <section aria-label="Family Health Overview" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Family Members */}
          <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 shadow-card hover:shadow-card-hover transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F]">
                Family Members
              </span>
              <div className="h-8 w-8 rounded-xl bg-[#E3FAF2] dark:bg-[#193833] text-[#006241] dark:text-[#38A394] flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF]">
              {selectedMemberFilter === 'All' ? familyMembers.length : 1}
            </p>
            <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F] mt-1 truncate">
              {selectedMemberFilter === 'All' ? 'Active Profiles' : activeMemberObj?.name || 'Selected Profile'}
            </p>
          </div>

          {/* Card 2: Medical Reports */}
          <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 shadow-card hover:shadow-card-hover transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F]">
                Medical Reports
              </span>
              <div className="h-8 w-8 rounded-xl bg-[#EEF4EF] dark:bg-[#193833] text-[#006241] dark:text-[#38A394] flex items-center justify-center">
                <FileText className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF]">
              {filteredReports.length}
            </p>
            <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F] mt-1">
              Digitized &amp; OCR Indexed
            </p>
          </div>

          {/* Card 3: Active Medications */}
          <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 shadow-card hover:shadow-card-hover transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F]">
                Active Medicines
              </span>
              <div className="h-8 w-8 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-[#006241] dark:text-[#38A394] flex items-center justify-center">
                <Pill className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF]">
              {filteredMedicines.length}
            </p>
            <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F] mt-1">
              Active Prescriptions
            </p>
          </div>

          {/* Card 4: Clinical Attention */}
          <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 shadow-card hover:shadow-card-hover transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F]">
                Clinical Attention
              </span>
              <div className="h-8 w-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-[#B86700] dark:text-amber-400 flex items-center justify-center">
                <Activity className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#EEF4EF]">
              {attentionCount}
            </p>
            <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F] mt-1 truncate">
              {attentionCount === 0 ? 'All values normal' : 'Requires Review'}
            </p>
          </div>
        </section>

        {/* 6. VITALS SUMMARY & TRENDS (Oura Wellness Journal & NerdWallet Data) */}
        <section aria-label="Vitals Summary" className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1D1D1F] dark:text-[#EEF4EF] tracking-tight">
                Vitals &amp; Clinical Measurements
              </h2>
              <p className="text-xs text-[#64666A] dark:text-[#8FA69F]">
                Latest verified physiological readings compared against AHA &amp; ADA standard clinical targets.
              </p>
            </div>

            <Link
              href="/dashboard/metrics"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#006241] dark:text-[#38A394] hover:underline"
            >
              <span>View All Trends</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Blood Pressure Card */}
            <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 flex items-center justify-center">
                    <HeartPulse className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#1D1D1F] dark:text-[#EEF4EF]">Blood Pressure (AHA)</h3>
                    <p className="text-[10px] text-[#64666A] dark:text-[#8FA69F]">Systolic / Diastolic Target: &lt;120/&lt;80 mmHg</p>
                  </div>
                </div>

                {bpStatus && (
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${bpStatus.badge}`}>
                    {bpStatus.category}
                  </span>
                )}
              </div>

              {latestBp ? (
                <div className="flex items-baseline justify-between pt-1 border-t border-[#E1DCD3]/60 dark:border-white/10">
                  <div>
                    <span className="text-3xl font-extrabold text-[#1D1D1F] dark:text-[#EEF4EF] tracking-tight">
                      {latestBp.metric_value}
                    </span>
                    <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F] ml-1.5">
                      {latestBp.unit || 'mmHg'}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#64666A] dark:text-[#8FA69F]">
                    Recorded: {latestBp.test_date || 'Recent'}
                  </span>
                </div>
              ) : (
                <div className="pt-2 text-center py-4 bg-[#F6F5F4] dark:bg-[#122825] rounded-xl border border-dashed border-[#E1DCD3] dark:border-white/10">
                  <p className="text-xs text-[#64666A] dark:text-[#8FA69F]">
                    No blood pressure readings documented for this profile yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsLogVitalOpen(true)}
                    className="mt-2 text-xs font-bold text-[#006241] dark:text-[#38A394] hover:underline"
                  >
                    + Log or Scan Blood Pressure
                  </button>
                </div>
              )}
            </div>

            {/* Blood Glucose Card */}
            <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 flex items-center justify-center">
                    <Droplet className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#1D1D1F] dark:text-[#EEF4EF]">Blood Glucose (ADA)</h3>
                    <p className="text-[10px] text-[#64666A] dark:text-[#8FA69F]">Fasting Target: 70–99 mg/dL</p>
                  </div>
                </div>

                {glucoseStatus && (
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${glucoseStatus.badge}`}>
                    {glucoseStatus.category}
                  </span>
                )}
              </div>

              {latestGlucose ? (
                <div className="flex items-baseline justify-between pt-1 border-t border-[#E1DCD3]/60 dark:border-white/10">
                  <div>
                    <span className="text-3xl font-extrabold text-[#1D1D1F] dark:text-[#EEF4EF] tracking-tight">
                      {latestGlucose.metric_value}
                    </span>
                    <span className="text-xs font-semibold text-[#64666A] dark:text-[#8FA69F] ml-1.5">
                      {latestGlucose.unit || 'mg/dL'}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#64666A] dark:text-[#8FA69F]">
                    Recorded: {latestGlucose.test_date || 'Recent'}
                  </span>
                </div>
              ) : (
                <div className="pt-2 text-center py-4 bg-[#F6F5F4] dark:bg-[#122825] rounded-xl border border-dashed border-[#E1DCD3] dark:border-white/10">
                  <p className="text-xs text-[#64666A] dark:text-[#8FA69F]">
                    No blood glucose readings documented for this profile yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsLogVitalOpen(true)}
                    className="mt-2 text-xs font-bold text-[#006241] dark:text-[#38A394] hover:underline"
                  >
                    + Log Fasting or Post-Meal Glucose
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 7. MEDICINE REMINDERS & SCANNER SPOTLIGHT (Starbucks Warmth & Slack Friendly) */}
        <section aria-label="Medicine Schedule & Scanner" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Column: Scheduled Medicines (7 cols) */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-5 sm:p-6 shadow-card space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-[#E1DCD3]/60 dark:border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-[#006241] dark:text-[#38A394] flex items-center justify-center">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#EEF4EF]">
                      Active Medication Schedule ({filteredMedicines.length})
                    </h3>
                    <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F]">
                      Prescriptions tracked in your family schedule
                    </p>
                  </div>
                </div>

                <Link
                  href="/dashboard/medicines"
                  className="text-xs font-bold text-[#006241] dark:text-[#38A394] hover:underline"
                >
                  Manage All &rarr;
                </Link>
              </div>

              {filteredMedicines.length > 0 ? (
                <div className="divide-y divide-[#E1DCD3]/50 dark:divide-white/10 pt-2 space-y-1">
                  {filteredMedicines.slice(0, 3).map((med) => (
                    <div key={med.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-[#1D1D1F] dark:text-[#EEF4EF] truncate">
                            {med.medicine_name}
                          </p>
                          {med.strength && (
                            <span className="px-2 py-0.2 rounded-full bg-[#E3FAF2] dark:bg-[#193833] text-[10px] font-bold text-[#006241] dark:text-[#38A394]">
                              {med.strength}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F] truncate mt-0.5">
                          {med.instructions || med.dosage || 'Take as prescribed by doctor'}
                        </p>
                      </div>

                      <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#EEF4EF] dark:bg-[#122825] text-[#006241] dark:text-[#38A394] text-[10px] font-bold">
                        {med.frequency || 'Daily'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-[#64666A] dark:text-[#8FA69F] space-y-1">
                  <p>No active prescriptions logged for this profile yet.</p>
                  <p className="text-[11px]">Scan your medicine strip or bottle to add it automatically.</p>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#E1DCD3]/50 dark:border-white/10 flex items-center justify-between">
              <span className="text-[11px] text-[#64666A] dark:text-[#8FA69F]">
                Verified against Indian CDSCO drug formulations
              </span>
              <Link
                href="/dashboard/medicines"
                className="text-xs font-bold text-[#006241] dark:text-[#38A394] hover:underline"
              >
                + Add Manual Medicine
              </Link>
            </div>
          </div>

          {/* Right Column: Prominent Medicine Scanner Spotlight (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl border border-[#006241]/20 bg-gradient-to-br from-[#006241] to-[#123F3A] text-white p-6 shadow-card flex flex-col justify-between">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold backdrop-blur-sm">
                <Camera className="h-3.5 w-3.5" />
                <span>Camera-First Medicine Scanner</span>
              </div>

              <h3 className="text-xl font-bold tracking-tight text-white">
                Scan Strip, Box or Bottle
              </h3>

              <p className="text-xs text-[#E3FAF2] leading-relaxed">
                Take a quick photo of your medicine strip or packaging. Built-in interactive crop &amp; contrast boost isolates the medicine name from packaging reflections.
              </p>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-[#E3FAF2]/90 pt-1">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#9FE870] shrink-0" />
                  <span>35+ Core Indian Drugs</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#9FE870] shrink-0" />
                  <span>CDSCO Schedule Tags</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#9FE870] shrink-0" />
                  <span>Food Timing Guidance</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#9FE870] shrink-0" />
                  <span>₹0 In-Browser OCR</span>
                </div>
              </div>
            </div>

            <div className="pt-5">
              <Link
                href="/dashboard/medicines/scanner"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#9FE870] hover:bg-[#8fd860] active:scale-95 text-[#123F3A] text-xs font-extrabold shadow-sm transition-transform"
              >
                <Camera className="h-4 w-4" />
                <span>Launch Camera Scanner Now</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 8. RECENT MEDICAL REPORTS (NerdWallet Comparison & Information Density) */}
        <section aria-label="Medical Reports Section" className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#1D1D1F] dark:text-[#EEF4EF] tracking-tight">
                  Recent Medical Documents ({filteredReports.length})
                </h2>
                <span className="rounded-full bg-[#E3FAF2] dark:bg-[#193833] px-2.5 py-0.5 text-xs font-bold text-[#006241] dark:text-[#E3FAF2]">
                  Indexed Vault
                </span>
              </div>
              <p className="text-xs text-[#64666A] dark:text-[#8FA69F]">
                Blood tests, hospital discharge papers, imaging, and prescriptions with OCR traceable extractions.
              </p>
            </div>

            {/* Search Bar */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#64666A]" />
              <input
                type="text"
                placeholder="Search reports or doctors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] pl-9 pr-3 py-2 text-xs text-[#1D1D1F] dark:text-[#EEF4EF] placeholder:text-[#64666A] focus:border-[#006241] focus:outline-none shadow-sm"
              />
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                  selectedCategory === cat
                    ? 'bg-[#006241] text-white shadow-sm'
                    : 'bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 text-[#64666A] dark:text-[#8FA69F] hover:bg-[#EEF4EF] hover:text-[#1D1D1F]'
                }`}
              >
                {categoryKeys[cat] || cat}
              </button>
            ))}
          </div>

          {/* Reports Grid */}
          {isLoadingReports ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-12 text-center shadow-card">
              <RefreshCw className="h-6 w-6 text-[#006241] animate-spin mb-2" />
              <p className="text-xs text-[#64666A] dark:text-[#8FA69F]">Loading verified medical documents...</p>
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
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E1DCD3] dark:border-white/10 bg-white/50 dark:bg-[#16332E]/50 p-12 text-center shadow-card">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4EF] dark:bg-[#193833] text-[#64666A] mb-3">
                <FileQuestion className="h-6 w-6 text-[#006241]" />
              </div>
              <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#EEF4EF]">
                No Medical Documents Found
              </h3>
              <p className="mt-1 text-xs text-[#64666A] dark:text-[#8FA69F] max-w-sm">
                No reports match your current search or category filter. Upload your lab tests or reset filters.
              </p>
              <div className="mt-3">
                <UploadButton members={familyMembers} onReportUploaded={handleReportUploaded} />
              </div>
            </div>
          )}
        </section>

        {/* 9. HEALTH QUICK ACTIONS WORKSPACE (Slack Interaction Consistency) */}
        <section aria-label="Quick Actions" className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-6 shadow-card space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#1D1D1F] dark:text-[#EEF4EF]">
              Health Quick Actions
            </h3>
            <p className="text-xs text-[#64666A] dark:text-[#8FA69F]">
              Direct shortcuts for prescription scanning, document archiving, and clinical profiles
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Link
              href="/dashboard/medicines/scanner"
              className="group flex items-center gap-3.5 p-4 rounded-xl border border-[#E1DCD3] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#122825] hover:border-[#006241] hover:bg-[#E3FAF2]/30 active:scale-95 transition-all"
            >
              <div className="h-10 w-10 rounded-lg bg-[#E3FAF2] text-[#006241] dark:bg-[#193833] flex items-center justify-center shrink-0">
                <Camera className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#1D1D1F] dark:text-[#EEF4EF]">Scan Medicine</h4>
                <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F]">Camera-first packaging OCR</p>
              </div>
            </Link>

            <div
              onClick={() => setIsLogVitalOpen(true)}
              className="group flex items-center gap-3.5 p-4 rounded-xl border border-[#E1DCD3] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#122825] hover:border-[#006241] hover:bg-[#E3FAF2]/30 active:scale-95 transition-all cursor-pointer"
            >
              <div className="h-10 w-10 rounded-lg bg-[#EEF4EF] text-[#006241] dark:bg-[#193833] flex items-center justify-center shrink-0">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#1D1D1F] dark:text-[#EEF4EF]">Log Vital Reading</h4>
                <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F]">Record BP, Glucose &amp; SpO2</p>
              </div>
            </div>

            <div
              onClick={() => setIsAddMemberOpen(true)}
              className="group flex items-center gap-3.5 p-4 rounded-xl border border-[#E1DCD3] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#122825] hover:border-[#006241] hover:bg-[#E3FAF2]/30 active:scale-95 transition-all cursor-pointer"
            >
              <div className="h-10 w-10 rounded-lg bg-[#E3FAF2] text-[#006241] dark:bg-[#193833] flex items-center justify-center shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#1D1D1F] dark:text-[#EEF4EF]">Add Family Member</h4>
                <p className="text-[11px] text-[#64666A] dark:text-[#8FA69F]">New medical profile</p>
              </div>
            </div>

            <Link
              href="/dashboard/emergency"
              className="group flex items-center gap-3.5 p-4 rounded-xl border border-[#DC2626]/30 bg-rose-50/40 dark:bg-rose-950/20 hover:border-[#DC2626] active:scale-95 transition-all"
            >
              <div className="h-10 w-10 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-rose-900 dark:text-rose-200">Emergency QR</h4>
                <p className="text-[11px] text-rose-700 dark:text-rose-300">Public paramedic pass</p>
              </div>
            </Link>
          </div>
        </section>

        {/* 10. NEARBY HOSPITALS & EMERGENCY NAVIGATION */}
        <section id="nearby-hospitals" className="scroll-mt-20">
          <NearbyHospitalsCard />
        </section>

        {/* 11. FAMILY PHOTO MEMORIES STUDIO */}
        <FamilyMemoryCard onOpenStudio={() => setIsStudioOpen(true)} />
      </main>

      {/* MODALS */}
      {/* Log Vital Modal */}
      <LogVitalModal
        isOpen={isLogVitalOpen}
        onClose={() => setIsLogVitalOpen(false)}
        members={familyMembers}
        defaultMemberId={selectedMemberFilter === 'All' ? familyMembers[0]?.id : selectedMemberFilter}
        onVitalLogged={handleRefresh}
      />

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

      {/* Family Photo Memories Studio Modal */}
      <FamilyPhotoStudio
        isModal
        isOpen={isStudioOpen}
        onClose={() => setIsStudioOpen(false)}
      />
    </div>
  )
}
